const { app, BrowserWindow, Tray, Menu, ipcMain } = require("electron");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const tls = require("tls");
const net = require("net");
const initSqlJs = require("sql.js");

const isDev = !app.isPackaged;

let mainWindow;
let splash;
let tray;
let SQL;
let db;
let dbPath;
let emailWatchTimer;
let emailWatchRunning = false;
let emailWatchStatus = {
  enabled: false,
  running: false,
  lastCheckedAt: null,
  lastError: "",
  lastDebug: "",
  lastScan: {
    messages: 0,
    attachments: 0,
    parsed: 0,
    created: 0,
  },
  created: 0,
};

const nowIso = () => new Date().toISOString();
const LICENSE_SECRET = "AR-INFOTECH-LICENSE-GENERATOR-2026";
const LICENSE_SALT = "ar-infotech-license-salt-v1";
const encoder = new TextEncoder();

function loadEnvFile({ override = false } = {}) {
  const possibleEnvPaths = [
    path.join(__dirname, ".env"),
    path.join(__dirname, "../.env"),
    path.join(process.resourcesPath || "", ".env"),
    path.join(app.getPath("userData"), ".env"),
    path.join(path.dirname(app.getPath("exe")), ".env"),
  ];
  const envPath = possibleEnvPaths.find((candidate) => candidate && fs.existsSync(candidate));
  if (!envPath) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [key, ...valueParts] = trimmed.split("=");
    const value = valueParts.join("=").trim().replace(/^["']|["']$/g, "");
    if (override || !process.env[key.trim()]) {
      process.env[key.trim()] = value;
    }
  }
}

function toBase64Url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function canonicalize(value) {
  return JSON.stringify(
    Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = value[key];
        return acc;
      }, {})
  );
}

async function digest(value) {
  const hash = await crypto.webcrypto.subtle.digest("SHA-256", encoder.encode(value));
  return toBase64Url(new Uint8Array(hash));
}

async function deriveAesKey() {
  const baseKey = await crypto.webcrypto.subtle.importKey(
    "raw",
    encoder.encode(LICENSE_SECRET),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.webcrypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode(LICENSE_SALT),
      iterations: 150000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"]
  );
}

function getPrivateKey() {
  const keyBasePath = app.isPackaged ? process.resourcesPath : __dirname;
  return fs.readFileSync(path.join(keyBasePath, "keys/private.pem"), "utf8");
}

function createLicensePayload(form) {
  const tallyLicense = String(form.tallyLicense || "").trim().toUpperCase();

  return {
    version: 1,
    licenseNumber: `FSCLN${tallyLicense}`,
    machineId: String(form.machineId || "").trim(),
    startDate: form.startDate,
    endDate: form.endDate,
    tallyLicense,
    partnerId: String(form.partnerCode || form.partnerId || "").trim(),
    partnerName: String(form.partnerName || "").trim(),
    partnerFirmName: String(form.partnerFirmName || "").trim(),
    partnerSupportContacts: String(form.partnerSupportContacts || form.supportContacts || "").trim(),
    issuedAt: nowIso(),
    issuer: "AR Infotech",
  };
}

async function generateSignedLicense(form) {
  const payload = createLicensePayload(form);
  const canonicalPayload = canonicalize(payload);
  const aesKey = await deriveAesKey();
  const iv = crypto.webcrypto.getRandomValues(new Uint8Array(12));
  const cipherBytes = await crypto.webcrypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    aesKey,
    encoder.encode(canonicalPayload)
  );

  const encodedIv = toBase64Url(iv);
  const encryptedPayload = toBase64Url(new Uint8Array(cipherBytes));
  const payloadHash = await digest(canonicalPayload);
  const signData = `${encodedIv}.${encryptedPayload}.${payloadHash}`;
  const signature = toBase64Url(
    crypto.sign("sha256", Buffer.from(signData, "utf8"), getPrivateKey())
  );

  const license = {
    licenseKey: `${encodedIv}.${encryptedPayload}.${signature}`,
    payload,
    payloadHash,
    signature,
    algorithm: "AES-256-GCM + RSA-SHA256",
    signatureAlgorithm: "RSA-SHA256",
    version: 1,
  };

  return {
    ...license,
    licenseJson: JSON.stringify(
      {
        type: "AR_INFOTECH_LICENSE",
        version: license.version,
        algorithm: license.algorithm,
        signatureAlgorithm: license.signatureAlgorithm,
        licenseKey: license.licenseKey,
        payloadHash: license.payloadHash,
        signature: license.signature,
        createdAt: license.payload.issuedAt,
      },
      null,
      2
    ),
  };
}

async function initDatabase() {
  SQL = await initSqlJs({
    locateFile: (file) => require.resolve(`sql.js/dist/${file}`),
  });

  dbPath = path.join(app.getPath("userData"), "license-admin.sqlite");
  db = fs.existsSync(dbPath)
    ? new SQL.Database(fs.readFileSync(dbPath))
    : new SQL.Database();

  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id INTEGER,
      name TEXT NOT NULL,
      company TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(agent_id) REFERENCES agents(id)
    );

    CREATE TABLE IF NOT EXISTS agents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_id TEXT,
      firm_name TEXT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      support_contacts TEXT,
      address TEXT,
      city TEXT,
      state TEXT,
      gstin TEXT,
      tally_partner_type TEXT,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS licenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      partner_id INTEGER,
      partner_code TEXT,
      partner_name TEXT,
      license_number TEXT NOT NULL,
      machine_id TEXT NOT NULL,
      tally_license TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      license_key TEXT NOT NULL,
      license_json TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(customer_id) REFERENCES customers(id),
      FOREIGN KEY(partner_id) REFERENCES agents(id)
    );

    CREATE TABLE IF NOT EXISTS activation_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      partner_id INTEGER,
      partner_reference TEXT,
      customer_name TEXT NOT NULL,
      company TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      license_number TEXT,
      machine_id TEXT NOT NULL,
      tally_license TEXT NOT NULL,
      start_date TEXT,
      end_date TEXT,
      source_email TEXT,
      source_subject TEXT,
      source_message_id TEXT,
      raw_request TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );
  `);

  const customerColumns = allRows("PRAGMA table_info(customers)");
  const hasAgentId = customerColumns.some((column) => column.name === "agent_id");

  if (!hasAgentId) {
    db.exec("ALTER TABLE customers ADD COLUMN agent_id INTEGER");
  }

  const agentColumns = allRows("PRAGMA table_info(agents)");
  const agentColumnNames = agentColumns.map((column) => column.name);
  const agentMigrations = [
    ["partner_id", "TEXT"],
    ["firm_name", "TEXT"],
    ["support_contacts", "TEXT"],
    ["address", "TEXT"],
    ["city", "TEXT"],
    ["state", "TEXT"],
    ["gstin", "TEXT"],
    ["tally_partner_type", "TEXT"],
  ];

  for (const [name, type] of agentMigrations) {
    if (!agentColumnNames.includes(name)) {
      db.exec(`ALTER TABLE agents ADD COLUMN ${name} ${type}`);
    }
  }

  const licenseColumns = allRows("PRAGMA table_info(licenses)");
  const licenseColumnNames = licenseColumns.map((column) => column.name);
  const licenseMigrations = [
    ["partner_id", "INTEGER"],
    ["partner_code", "TEXT"],
    ["partner_name", "TEXT"],
  ];

  for (const [name, type] of licenseMigrations) {
    if (!licenseColumnNames.includes(name)) {
      db.exec(`ALTER TABLE licenses ADD COLUMN ${name} ${type}`);
    }
  }

  const requestColumns = allRows("PRAGMA table_info(activation_requests)");
  const requestColumnNames = requestColumns.map((column) => column.name);
  const requestMigrations = [
    ["customer_id", "INTEGER"],
    ["partner_id", "INTEGER"],
    ["partner_reference", "TEXT"],
    ["customer_name", "TEXT"],
    ["company", "TEXT"],
    ["email", "TEXT"],
    ["phone", "TEXT"],
    ["license_number", "TEXT"],
    ["machine_id", "TEXT"],
    ["tally_license", "TEXT"],
    ["start_date", "TEXT"],
    ["end_date", "TEXT"],
    ["source_email", "TEXT"],
    ["source_subject", "TEXT"],
    ["source_message_id", "TEXT"],
    ["raw_request", "TEXT"],
    ["status", "TEXT"],
    ["created_at", "TEXT"],
  ];

  for (const [name, type] of requestMigrations) {
    if (!requestColumnNames.includes(name)) {
      db.exec(`ALTER TABLE activation_requests ADD COLUMN ${name} ${type}`);
    }
  }

  persistDatabase();
}

function persistDatabase() {
  if (!db || !dbPath) return;
  fs.writeFileSync(dbPath, Buffer.from(db.export()));
}

function allRows(sql, params = []) {
  const statement = db.prepare(sql);
  statement.bind(params);
  const rows = [];

  while (statement.step()) {
    rows.push(statement.getAsObject());
  }
  statement.free();
  return rows;
}

function run(sql, params = []) {
  const statement = db.prepare(sql);
  statement.run(params);
  statement.free();
  persistDatabase();
}

function getLicenseStatus(endDate) {
  return new Date() > new Date(endDate) ? "Expired" : "Active";
}

function getPartnerDateCode(date = new Date()) {
  const year = String(date.getFullYear()).slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function buildPartnerCode(id) {
  return `FSCP-${getPartnerDateCode()}-${String(id).padStart(3, "0")}`;
}

function getEmailConfig() {
  loadEnvFile({ override: true });

  const host = process.env.EMAIL_IMAP_HOST || process.env.IMAP_HOST;
  const user = process.env.EMAIL_IMAP_USER || process.env.IMAP_USER;
  const password = process.env.EMAIL_IMAP_PASSWORD || process.env.IMAP_PASSWORD;
  const port = Number(process.env.EMAIL_IMAP_PORT || process.env.IMAP_PORT || 993);
  const tlsEnabled = String(process.env.EMAIL_IMAP_TLS || process.env.IMAP_TLS || "true") !== "false";

  return {
    host,
    port,
    user,
    password,
    tls: tlsEnabled,
    mailbox: process.env.EMAIL_IMAP_MAILBOX || process.env.IMAP_MAILBOX || "INBOX",
    pollMs: Number(process.env.EMAIL_POLL_MS || process.env.IMAP_POLL_MS || 30000),
    lookbackDays: Number(process.env.EMAIL_LOOKBACK_DAYS || process.env.IMAP_LOOKBACK_DAYS || 14),
    subjectKeywords: String(
      process.env.EMAIL_ACTIVATION_KEYWORDS || "activation,activation request,license request,licence request,.req"
    )
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  };
}

function getSmtpConfig() {
  loadEnvFile({ override: true });

  return {
    host: process.env.EMAIL_SMTP_HOST || process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.EMAIL_SMTP_PORT || process.env.SMTP_PORT || 465),
    user:
      process.env.EMAIL_SMTP_USER ||
      process.env.SMTP_USER ||
      process.env.EMAIL_IMAP_USER ||
      process.env.IMAP_USER,
    password:
      process.env.EMAIL_SMTP_PASSWORD ||
      process.env.SMTP_PASSWORD ||
      process.env.EMAIL_IMAP_PASSWORD ||
      process.env.IMAP_PASSWORD,
    tls: String(process.env.EMAIL_SMTP_TLS || process.env.SMTP_TLS || "true") !== "false",
    fromName: process.env.EMAIL_FROM_NAME || "Sathi Connect",
  };
}

function decodeMimeHeader(value = "") {
  return String(value).replace(/=\?([^?]+)\?([BQ])\?([^?]+)\?=/gi, (_match, charset, encoding, text) => {
    const buffer =
      encoding.toUpperCase() === "B"
        ? Buffer.from(text, "base64")
        : Buffer.from(text.replace(/_/g, " ").replace(/=([0-9A-F]{2})/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16))), "binary");
    return buffer.toString(/^utf-?8$/i.test(charset) ? "utf8" : "latin1");
  });
}

function parseHeaders(headerText = "") {
  const headers = {};
  const unfolded = String(headerText).replace(/\r?\n[ \t]+/g, " ");
  for (const line of unfolded.split(/\r?\n/)) {
    const index = line.indexOf(":");
    if (index === -1) continue;
    headers[line.slice(0, index).trim().toLowerCase()] = line.slice(index + 1).trim();
  }
  return headers;
}

function getHeaderParam(header = "", name) {
  const expression = new RegExp(`${name}\\*?=(?:"([^"]+)"|([^;]+))`, "i");
  const match = String(header).match(expression);
  if (!match) return "";
  const value = decodeMimeHeader((match[1] || match[2] || "").trim());
  const encoded = value.match(/^utf-?8''(.+)$/i);
  return encoded ? decodeURIComponent(encoded[1]) : value;
}

function decodeQuotedPrintable(value = "") {
  return String(value)
    .replace(/=\r?\n/g, "")
    .replace(/=([0-9A-F]{2})/gi, (_match, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function decodeMimeBody(body, encoding) {
  const normalized = String(encoding || "").toLowerCase();
  if (normalized === "base64") {
    return Buffer.from(String(body).replace(/\s/g, ""), "base64").toString("utf8");
  }
  if (normalized === "quoted-printable") {
    return decodeQuotedPrintable(body);
  }
  return String(body || "");
}

function splitMimeParts(raw, boundary) {
  if (!boundary) return [];
  const delimiter = `--${boundary}`;
  return String(raw)
    .split(delimiter)
    .slice(1)
    .map((part) => part.replace(/^\r?\n/, "").replace(/\r?\n--\r?\n?$/, ""))
    .filter((part) => part.trim() && part.trim() !== "--");
}

function collectMimeParts(raw, output = []) {
  const [rawHeaders, ...bodyParts] = String(raw).split(/\r?\n\r?\n/);
  const headers = parseHeaders(rawHeaders);
  const body = bodyParts.join("\r\n\r\n");
  const boundary = getHeaderParam(headers["content-type"] || "", "boundary");

  if (boundary) {
    for (const part of splitMimeParts(body, boundary)) {
      collectMimeParts(part, output);
    }
    return output;
  }

  output.push({ headers, body });
  return output;
}

function parseAttachments(rawEmail) {
  const [rawHeaders, ...bodyParts] = String(rawEmail).split(/\r?\n\r?\n/);
  const headers = parseHeaders(rawHeaders);
  const parts = collectMimeParts(rawEmail);
  const attachments = [];
  const filenames = [];
  const textBodies = [];

  for (const part of parts) {
    const partHeaders = part.headers;
    const disposition = partHeaders["content-disposition"] || "";
    const partContentType = partHeaders["content-type"] || "";
    const filename =
      getHeaderParam(disposition, "filename") ||
      getHeaderParam(partContentType, "name");

    if (filename) {
      filenames.push(filename);
    }

    const normalizedFilename = String(filename || "").toLowerCase();
    const isRequestAttachment =
      normalizedFilename.includes(".req") ||
      normalizedFilename.includes("activation-request") ||
      normalizedFilename.includes("activation_request") ||
      normalizedFilename.includes("license-request") ||
      normalizedFilename.includes("license_request");

    if (!filename && /^text\/plain/i.test(partContentType)) {
      textBodies.push(decodeMimeBody(part.body, partHeaders["content-transfer-encoding"]));
    }

    if (!filename || !isRequestAttachment) continue;

    attachments.push({
      filename,
      content: decodeMimeBody(part.body, partHeaders["content-transfer-encoding"]),
    });
  }

  return {
    headers,
    attachments,
    filenames,
    textBodies,
  };
}

function normalizeRequestKeys(value) {
  const normalized = {};
  for (const [key, fieldValue] of Object.entries(value || {})) {
    const simpleKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    normalized[simpleKey] = fieldValue;
  }
  return normalized;
}

function getFirstValue(source, keys, fallback = "") {
  for (const key of keys) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    const value = source[normalizedKey];
    if (value !== undefined && value !== null && String(value).trim()) {
      return String(value).trim();
    }
  }
  return fallback;
}

function resolvePartnerId(reference) {
  const value = String(reference || "").trim();
  if (!value) return null;

  const normalizedValue = value.toLowerCase();
  const partner = allRows(
    `
      SELECT id
      FROM agents
      WHERE
        lower(coalesce(partner_id, '')) = ?
        OR lower(coalesce(name, '')) = ?
        OR lower(coalesce(firm_name, '')) = ?
        OR lower(coalesce(email, '')) = ?
      ORDER BY id DESC
      LIMIT 1
    `,
    [normalizedValue, normalizedValue, normalizedValue, normalizedValue]
  )[0];

  return partner?.id || null;
}

function parseReqContent(content) {
  const trimmed = String(content || "").trim().replace(/^\uFEFF/, "");
  let parsed;

  try {
    parsed = JSON.parse(trimmed);
  } catch {
    parsed = {};
    for (const line of trimmed.split(/\r?\n/)) {
      const index = line.search(/[:=]/);
      if (index === -1) continue;
      parsed[line.slice(0, index).trim()] = line.slice(index + 1).trim();
    }
  }

  const normalized = normalizeRequestKeys(parsed);
  const customerName = getFirstValue(normalized, ["customerName", "name", "clientName", "partyName"], "Unknown Customer");
  const company = getFirstValue(normalized, ["company", "companyName", "businessName", "organization"], customerName);
  const machineId = getFirstValue(normalized, ["machineId", "machineCode", "computerId", "systemId", "hardwareId"]);
  const tallyLicense = getFirstValue(normalized, [
    "tallyLicense",
    "tallySerial",
    "tallySerialNumber",
    "tallyLicenseNo",
    "tallyNumber",
  ]);

  if (!machineId || !tallyLicense) {
    throw new Error("Request file must include machine id and tally license");
  }

  return {
    customerName,
    company,
    email: getFirstValue(normalized, ["email", "customerEmail"]),
    phone: getFirstValue(normalized, ["phone", "mobile", "contact"]),
    partnerReference: getFirstValue(normalized, [
      "referenceId",
      "reference",
      "partnerId",
      "partnerCode",
      "partnerName",
      "agentId",
      "agentName",
    ]),
    licenseNumber: getFirstValue(normalized, [
      "licenseNumber",
      "licenseNumbers",
      "licenseNo",
      "activationNo",
      "sathiLicence",
      "sathiLicense",
      "licence",
      "license",
    ]),
    machineId,
    tallyLicense: getFirstValue(normalized, [
      "tallyLicense",
      "tallySerial",
      "tallySerialNumber",
      "tallyLicenseNo",
      "tallyNumber",
    ]),
    startDate: getFirstValue(normalized, ["startDate", "fromDate"]),
    endDate: getFirstValue(normalized, ["endDate", "expiryDate", "toDate"]),
    rawRequest: trimmed,
  };
}

function findOrCreateCustomer(request) {
  const partnerId = resolvePartnerId(request.partnerReference);
  const existing = allRows(
    `
      SELECT id
      FROM customers
      WHERE lower(name) = lower(?) AND lower(company) = lower(?)
      ORDER BY id DESC
      LIMIT 1
    `,
    [request.customerName, request.company]
  )[0];

  if (existing?.id) {
    if (partnerId) {
      run("UPDATE customers SET agent_id = ? WHERE id = ?", [partnerId, existing.id]);
    }
    return {
      customerId: existing.id,
      partnerId,
    };
  }

  const createdAt = nowIso();
  run(
    `
      INSERT INTO customers (agent_id, name, company, email, phone, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      partnerId,
      request.customerName,
      request.company,
      request.email,
      request.phone,
      "Created automatically from activation request email.",
      createdAt,
    ]
  );

  const customerId = allRows(
    `
      SELECT id
      FROM customers
      WHERE created_at = ?
      ORDER BY id DESC
      LIMIT 1
    `,
    [createdAt]
  )[0]?.id;

  return {
    customerId,
    partnerId,
  };
}

function createActivationRequest(request, source) {
  const messageId = String(source.messageId || "").trim();

  if (messageId) {
    const duplicate = allRows(
      "SELECT id FROM activation_requests WHERE source_message_id = ? AND machine_id = ? LIMIT 1",
      [messageId, request.machineId]
    )[0];
    if (duplicate?.id) return false;
  }

  const linkedIds = findOrCreateCustomer(request);
  run(
    `
      INSERT INTO activation_requests (
        customer_id, partner_id, partner_reference, customer_name, company, email, phone, license_number,
        machine_id, tally_license, start_date, end_date,
        source_email, source_subject, source_message_id, raw_request, status, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      linkedIds.customerId || null,
      linkedIds.partnerId || null,
      request.partnerReference,
      request.customerName,
      request.company,
      request.email,
      request.phone,
      request.licenseNumber,
      request.machineId,
      request.tallyLicense,
      request.startDate,
      request.endDate,
      source.from,
      source.subject,
      messageId,
      request.rawRequest,
      "Pending",
      nowIso(),
    ]
  );
  return true;
}

class ImapClient {
  constructor(config) {
    this.config = config;
    this.socket = null;
    this.buffer = "";
    this.tag = 0;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const options = {
        host: this.config.host,
        port: this.config.port,
        servername: this.config.host,
      };
      this.socket = this.config.tls ? tls.connect(options) : net.connect(options);
      this.socket.setEncoding("utf8");
      this.socket.once("error", reject);
      this.socket.once("connect", () => {
        if (!this.config.tls) resolve();
      });
      this.socket.once("secureConnect", resolve);
      this.socket.on("data", (chunk) => {
        this.buffer += chunk;
      });
    }).then(() => this.readUntil((text) => /^\* OK/m.test(text)));
  }

  async command(command) {
    const tag = `A${++this.tag}`;
    this.buffer = "";
    this.socket.write(`${tag} ${command}\r\n`);
    const response = await this.readUntil((text) => new RegExp(`^${tag} (OK|NO|BAD)`, "m").test(text));
    if (!new RegExp(`^${tag} OK`, "m").test(response)) {
      throw new Error(response.split(/\r?\n/).find((line) => line.startsWith(tag)) || "IMAP command failed");
    }
    return response;
  }

  readUntil(done, timeoutMs = 30000) {
    return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      const check = () => {
        if (done(this.buffer)) {
          resolve(this.buffer);
          return;
        }
        if (Date.now() - startedAt > timeoutMs) {
          reject(new Error("IMAP timeout"));
          return;
        }
        setTimeout(check, 50);
      };
      check();
    });
  }

  close() {
    if (this.socket) {
      this.socket.end();
      this.socket.destroy();
    }
  }
}

class SmtpClient {
  constructor(config) {
    this.config = config;
    this.socket = null;
    this.buffer = "";
  }

  connect() {
    return new Promise((resolve, reject) => {
      const options = {
        host: this.config.host,
        port: this.config.port,
        servername: this.config.host,
      };
      this.socket = this.config.tls ? tls.connect(options) : net.connect(options);
      this.socket.setEncoding("utf8");
      this.socket.once("error", reject);
      this.socket.once("connect", () => {
        if (!this.config.tls) resolve();
      });
      this.socket.once("secureConnect", resolve);
      this.socket.on("data", (chunk) => {
        this.buffer += chunk;
      });
    }).then(() => this.readResponse([220]));
  }

  async command(command, okCodes = [250]) {
    this.buffer = "";
    this.socket.write(`${command}\r\n`);
    return this.readResponse(okCodes);
  }

  readResponse(okCodes, timeoutMs = 30000) {
    return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      const check = () => {
        const lines = this.buffer.split(/\r?\n/).filter(Boolean);
        let lastLine = "";
        for (let index = lines.length - 1; index >= 0; index -= 1) {
          if (/^\d{3} /.test(lines[index])) {
            lastLine = lines[index];
            break;
          }
        }
        if (lastLine) {
          const code = Number(lastLine.slice(0, 3));
          if (okCodes.includes(code)) {
            resolve(this.buffer);
            return;
          }
          reject(new Error(lastLine));
          return;
        }
        if (Date.now() - startedAt > timeoutMs) {
          reject(new Error("SMTP timeout"));
          return;
        }
        setTimeout(check, 50);
      };
      check();
    });
  }

  close() {
    if (this.socket) {
      this.socket.end();
      this.socket.destroy();
    }
  }
}

function quoteImap(value) {
  return `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function quoteAddress(value) {
  return `<${String(value || "").trim()}>`;
}

function encodeMailboxName(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"');
}

function wrapBase64(value) {
  return String(value || "").replace(/.{1,76}/g, "$&\r\n").trimEnd();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildDetailRows(rows) {
  return rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="width: 230px; padding: 12px 18px 12px 0; border-top: 1px solid #e7edf5; color: #526985; font-weight: 700; vertical-align: top;">${escapeHtml(label)}</td>
          <td style="padding: 12px 0; border-top: 1px solid #e7edf5; color: #001a3d; vertical-align: top;">${escapeHtml(value || "-")}</td>
        </tr>`
    )
    .join("");
}

function buildLicenseEmail({ to, customerName, company, partnerName, license }) {
  const boundary = `AR-LICENSE-${Date.now()}-${crypto.randomBytes(8).toString("hex")}`;
  const licenseNumber = String(license.licenseNumber || "license").replace(/[^\w.-]+/g, "_");
  const filename = `${licenseNumber}.lic`;
  const subject = `License Activation - ${company || customerName || license.licenseNumber}`;
  const textBody = [
    `Hello ${customerName || "Customer"},`,
    "",
    "Your license activation has been activated. Use attachement file for activation license in app. ",
    "",
    `License number: ${license.licenseNumber}`,
    `Tally serial number: ${license.tallyLicense}`,
    `Machine ID: ${license.machineId}`,
    `Start date: ${license.startDate}`,
    `End date: ${license.endDate}`,
    "",
    "The generated license file is attached to this email.",
    "",
    "Regards,",
    partnerName || "Sathi Connect",
  ].join("\r\n");

  const headers = [
    `From: "${encodeMailboxName(getSmtpConfig().fromName)}" ${quoteAddress(getSmtpConfig().user)}`,
    `To: ${quoteAddress(to)}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
  ].join("\r\n");

  return `${headers}\r\n\r\n--${boundary}\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: 7bit\r\n\r\n${textBody}\r\n\r\n--${boundary}\r\nContent-Type: application/json; name="${filename}"\r\nContent-Disposition: attachment; filename="${filename}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrapBase64(Buffer.from(license.licenseJson || "", "utf8").toString("base64"))}\r\n--${boundary}--\r\n`;
}

function buildPartnerWelcomeEmail({ partner }) {
  const config = getSmtpConfig();
  const subject = "Partner Registration - FlowupS Sathi Connect";
  const rows = buildDetailRows([
    ["Partner ID", partner.partnerId || partner.partnerCode],
    ["Partner name", partner.name],
    ["Firm name", partner.firmName],
    ["Email", partner.email],
    ["Phone number", partner.phone],
    ["Support contacts", partner.supportContacts],
    ["City", partner.city],
    ["State", partner.state],
    ["GSTIN", partner.gstin],
    ["Tally partner type", partner.tallyPartnerType],
  ]);
  const htmlBody = `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
  </head>
  <body style="margin: 0; padding: 0; background: #f4f7fb; color: #001a3d; font-family: Arial, Helvetica, sans-serif;">
    <div style="background: #f4f7fb; padding: 25px 16px;">
      <div style="max-width: 720px; margin: 0 auto; background: #ffffff; border: 1px solid #d6e2f1; border-radius: 8px; padding: 26px 25px;">
        <h1 style="margin: 0 0 18px; font-size: 24px; line-height: 1.25; color: #001a3d;">Partner Registration</h1>
        <p style="margin: 0 0 22px; color: #243b63; font-size: 15px;">You have been added as a Tally Partner with FlowupS Sathi Connect.</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 15px;">${rows}</table>
        <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e7edf5; color: #243b63; font-size: 15px;">Regards,<br />FlowupS Sathi Connect</div>
      </div>
    </div>
  </body>
</html>`;

  return [
    `From: "${encodeMailboxName(config.fromName)}" ${quoteAddress(config.user)}`,
    `To: ${quoteAddress(partner.email)}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=utf-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    htmlBody,
  ].join("\r\n");
}

async function sendEmail({ to, message }) {
  const config = getSmtpConfig();
  if (!to) {
    return { sent: false, error: "Customer email is missing" };
  }
  if (!config.host || !config.user || !config.password) {
    return { sent: false, error: "SMTP email settings are not configured" };
  }

  const client = new SmtpClient(config);
  try {
    await client.connect();
    await client.command(`EHLO ${config.host}`, [250]);
    await client.command("AUTH LOGIN", [334]);
    await client.command(Buffer.from(config.user, "utf8").toString("base64"), [334]);
    await client.command(Buffer.from(config.password, "utf8").toString("base64"), [235]);
    await client.command(`MAIL FROM:${quoteAddress(config.user)}`, [250]);
    await client.command(`RCPT TO:${quoteAddress(to)}`, [250, 251]);
    await client.command("DATA", [354]);
    client.buffer = "";
    client.socket.write(`${message.replace(/^\./gm, "..")}\r\n.\r\n`);
    await client.readResponse([250]);
    await client.command("QUIT", [221]).catch(() => { });
    return { sent: true, error: "" };
  } catch (err) {
    return { sent: false, error: err.message || "Unable to send email" };
  } finally {
    client.close();
  }
}

async function sendLicenseEmail(license) {
  const customer = allRows(
    `
      SELECT
        customers.name,
        customers.company,
        customers.email,
        agents.name AS partnerName
      FROM customers
      LEFT JOIN agents ON agents.id = customers.agent_id
      WHERE customers.id = ?
      LIMIT 1
    `,
    [Number(license.customerId)]
  )[0];

  if (!customer?.email) {
    return { sent: false, error: "Customer email is missing" };
  }

  const message = buildLicenseEmail({
    to: customer.email,
    customerName: customer.name,
    company: customer.company,
    partnerName: license.partnerName || customer.partnerName,
    license,
  });

  return sendEmail({ to: customer.email, message });
}

function parseSearchUids(response) {
  const line = response.split(/\r?\n/).find((item) => item.startsWith("* SEARCH"));
  if (!line) return [];
  return line
    .replace("* SEARCH", "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function uniqueValues(values) {
  return Array.from(new Set(values.filter(Boolean)));
}

function parseFetchBody(response) {
  const literalMatch = response.match(/\{(\d+)\}\r?\n/);
  const lastTag = response.lastIndexOf("\r\nA");
  if (!literalMatch || lastTag === -1) return response;

  const start = literalMatch.index + literalMatch[0].length;
  const length = Number(literalMatch[1]);
  if (Number.isFinite(length) && length > 0) {
    return response.slice(start, start + length);
  }

  return response.slice(start, lastTag).replace(/\r\n\)\r\n$/, "");
}

async function processActivationEmails() {
  const config = getEmailConfig();
  emailWatchStatus.enabled = Boolean(config.host && config.user && config.password);

  if (!emailWatchStatus.enabled || emailWatchRunning) return;

  if (/^smtp\./i.test(config.host)) {
    emailWatchStatus.lastCheckedAt = nowIso();
    emailWatchStatus.lastError =
      "Use IMAP settings for receiving mail. Gmail IMAP host is imap.gmail.com on port 993.";
    return;
  }

  emailWatchRunning = true;
  emailWatchStatus.running = true;
  emailWatchStatus.lastCheckedAt = nowIso();
  const client = new ImapClient(config);

  try {
    await client.connect();
    await client.command(`LOGIN ${quoteImap(config.user)} ${quoteImap(config.password)}`);
    await client.command(`SELECT ${quoteImap(config.mailbox)}`);
    const since = new Date(Date.now() - config.lookbackDays * 24 * 60 * 60 * 1000);
    const sinceDate = `${since.getDate()}-${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][since.getMonth()]}-${since.getFullYear()}`;
    const searchResponses = [];
    for (const keyword of ["Activation", "Request", ".req"]) {
      searchResponses.push(
        await client.command(`UID SEARCH UNSEEN SINCE ${sinceDate} SUBJECT ${quoteImap(keyword)}`).catch(() => "")
      );
    }
    const fallbackResponse = await client.command(`UID SEARCH UNSEEN SINCE ${sinceDate}`).catch(() => "");
    const uids = uniqueValues([
      ...searchResponses.flatMap(parseSearchUids),
      ...parseSearchUids(fallbackResponse).slice(-25),
    ]);
    let created = 0;
    let attachmentCount = 0;
    let parsedCount = 0;
    const parseErrors = [];
    const filenames = [];

    for (const uid of uids) {
      const fetchResponse = await client.command(`UID FETCH ${uid} BODY[]`);
      const rawEmail = parseFetchBody(fetchResponse);
      const parsedEmail = parseAttachments(rawEmail);
      filenames.push(...parsedEmail.filenames);
      const subject = decodeMimeHeader(parsedEmail.headers.subject || "");
      const subjectMatches = config.subjectKeywords.some((keyword) => subject.toLowerCase().includes(keyword));

      if (!subjectMatches && parsedEmail.attachments.length === 0) continue;

      const bodyCandidates = subjectMatches
        ? parsedEmail.textBodies
          .filter((body) => /machine id|tally serial|sathi licen[cs]e|customer name|partner id/i.test(body))
          .map((body, index) => ({ filename: `email-body-${index + 1}.txt`, content: body }))
        : [];
      const requestCandidates = [...parsedEmail.attachments, ...bodyCandidates];

      let createdFromMessage = false;
      for (const attachment of requestCandidates) {
        attachmentCount += 1;
        try {
          const request = parseReqContent(attachment.content);
          parsedCount += 1;
          const didCreate = createActivationRequest(request, {
            from: decodeMimeHeader(parsedEmail.headers.from || ""),
            subject,
            messageId: parsedEmail.headers["message-id"] || `${uid}:${attachment.filename}`,
          });
          createdFromMessage = createdFromMessage || didCreate;
          if (didCreate) created += 1;
        } catch (err) {
          parseErrors.push(`${attachment.filename}: ${err.message}`);
        }
      }

      if (createdFromMessage) {
        await client.command(`UID STORE ${uid} +FLAGS (\\Seen)`);
      }
    }

    emailWatchStatus.created += created;
    emailWatchStatus.lastScan = {
      messages: uids.length,
      attachments: attachmentCount,
      parsed: parsedCount,
      created,
    };
    const filenameDebug = filenames.length ? ` Saw file(s): ${filenames.slice(0, 4).join(", ")}.` : "";
    emailWatchStatus.lastDebug = `Scanned ${uids.length} recent messages, found ${attachmentCount} request attachment(s), parsed ${parsedCount}, created ${created}.${filenameDebug}`;
    emailWatchStatus.lastError = "";
    if (parseErrors.length > 0) {
      emailWatchStatus.lastError = parseErrors.slice(0, 2).join(" | ");
    }
    if (created > 0 && mainWindow) {
      mainWindow.webContents.send("activation-requests:changed", { created });
    }
    await client.command("LOGOUT").catch(() => { });
  } catch (err) {
    emailWatchStatus.lastError = err.message || "Email watcher failed";
  } finally {
    client.close();
    emailWatchRunning = false;
    emailWatchStatus.running = false;
  }
}

function startEmailWatcher() {
  const config = getEmailConfig();
  emailWatchStatus.enabled = Boolean(config.host && config.user && config.password);
  if (!emailWatchStatus.enabled) return;

  clearInterval(emailWatchTimer);
  processActivationEmails();
  emailWatchTimer = setInterval(processActivationEmails, Math.max(config.pollMs, 30000));
}

function registerIpcHandlers() {
  ipcMain.handle("customers:list", () =>
    allRows(`
      SELECT
        customers.id,
        customers.agent_id AS agentId,
        customers.name,
        customers.company,
        customers.email,
        customers.phone,
        customers.notes,
        customers.created_at AS createdAt,
        agents.name AS agentName,
        agents.name AS partnerName,
        agents.firm_name AS partnerFirmName
      FROM customers
      LEFT JOIN agents ON agents.id = customers.agent_id
      ORDER BY customers.id DESC
    `)
  );

  ipcMain.handle("agents:list", () =>
    allRows(`
      SELECT
        id,
        partner_id AS partnerId,
        firm_name AS firmName,
        name,
        email,
        phone,
        support_contacts AS supportContacts,
        address,
        city,
        state,
        gstin,
        tally_partner_type AS tallyPartnerType,
        notes,
        created_at AS createdAt
      FROM agents
      ORDER BY id DESC
    `)
  );

  ipcMain.handle("agents:create", async (_event, agent) => {
    const createdAt = nowIso();
    const name = String(agent.name || "").trim();
    const firmName = String(agent.firmName || "").trim();

    if (!name || !firmName) {
      throw new Error("Partner name and firm name are required");
    }

    run(
      `
        INSERT INTO agents (
          partner_id, firm_name, name, email, phone,
          support_contacts, address, city, state, gstin, tally_partner_type, notes, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        "",
        firmName,
        name,
        String(agent.email || "").trim(),
        String(agent.phone || "").trim(),
        String(agent.supportContacts || "").trim(),
        String(agent.address || "").trim(),
        String(agent.city || "").trim(),
        String(agent.state || "").trim(),
        String(agent.gstin || "").trim().toUpperCase(),
        String(agent.tallyPartnerType || "").trim(),
        String(agent.notes || "").trim(),
        createdAt,
      ]
    );

    const savedPartner = allRows(
      `
        SELECT
          id,
          partner_id AS partnerId,
          firm_name AS firmName,
          name,
          email,
          phone,
          support_contacts AS supportContacts,
          address,
          city,
          state,
          gstin,
          tally_partner_type AS tallyPartnerType,
          notes,
          created_at AS createdAt
        FROM agents
        WHERE created_at = ?
        ORDER BY id DESC
        LIMIT 1
      `,
      [createdAt]
    )[0];

    const partnerId = buildPartnerCode(savedPartner.id);
    run("UPDATE agents SET partner_id = ? WHERE id = ?", [partnerId, savedPartner.id]);

    const savedPartnerWithCode = {
      ...savedPartner,
      partnerId,
    };
    let email = { sent: false, error: "Partner email is missing" };
    if (savedPartnerWithCode.email) {
      email = await sendEmail({
        to: savedPartnerWithCode.email,
        message: buildPartnerWelcomeEmail({ partner: savedPartnerWithCode }),
      });
    }

    return {
      ...savedPartnerWithCode,
      email,
    };
  });

  ipcMain.handle("agents:update", (_event, agent) => {
    const id = Number(agent.id);
    const name = String(agent.name || "").trim();
    const firmName = String(agent.firmName || "").trim();

    if (!id || !name || !firmName) {
      throw new Error("Partner id, name and firm name are required");
    }

    run(
      `
        UPDATE agents
        SET
          firm_name = ?,
          name = ?,
          email = ?,
          phone = ?,
          support_contacts = ?,
          address = ?,
          city = ?,
          state = ?,
          gstin = ?,
          tally_partner_type = ?,
          notes = ?
        WHERE id = ?
      `,
      [
        firmName,
        name,
        String(agent.email || "").trim(),
        String(agent.phone || "").trim(),
        String(agent.supportContacts || "").trim(),
        String(agent.address || "").trim(),
        String(agent.city || "").trim(),
        String(agent.state || "").trim(),
        String(agent.gstin || "").trim().toUpperCase(),
        String(agent.tallyPartnerType || "").trim(),
        String(agent.notes || "").trim(),
        id,
      ]
    );

    return allRows(
      `
        SELECT
          id,
          partner_id AS partnerId,
          firm_name AS firmName,
          name,
          email,
          phone,
          support_contacts AS supportContacts,
          address,
          city,
          state,
          gstin,
          tally_partner_type AS tallyPartnerType,
          notes,
          created_at AS createdAt
        FROM agents
        WHERE id = ?
        LIMIT 1
      `,
      [id]
    )[0];
  });

  ipcMain.handle("agents:delete", (_event, partnerId) => {
    const id = Number(partnerId);
    if (!id) {
      throw new Error("Partner id is required");
    }

    run("UPDATE customers SET agent_id = NULL WHERE agent_id = ?", [id]);
    run("UPDATE activation_requests SET partner_id = NULL WHERE partner_id = ?", [id]);
    run("UPDATE licenses SET partner_id = NULL WHERE partner_id = ?", [id]);
    run("DELETE FROM agents WHERE id = ?", [id]);
    return { success: true, partnerId: id };
  });

  ipcMain.handle("customers:create", (_event, customer) => {
    const createdAt = nowIso();
    const name = String(customer.name || "").trim();
    const company = String(customer.company || "").trim();

    if (!name || !company) {
      throw new Error("Customer name and company are required");
    }

    run(
      `
        INSERT INTO customers (agent_id, name, company, email, phone, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        customer.agentId ? Number(customer.agentId) : null,
        name,
        company,
        String(customer.email || "").trim(),
        String(customer.phone || "").trim(),
        String(customer.notes || "").trim(),
        createdAt,
      ]
    );

    const fetchedRows = allRows(
      `
        SELECT id, agent_id AS agentId, name, company, email, phone, notes, created_at AS createdAt
        FROM customers
        WHERE created_at = ?
        ORDER BY id DESC
        LIMIT 1
      `,
      [createdAt]
    );

    const savedCustomer = (fetchedRows && fetchedRows.length > 0) ? fetchedRows[0] : null;

    if (!savedCustomer) {
      throw new Error("Customer saved, but insert id was not returned");
    }
    return savedCustomer;
  });
  ipcMain.handle("customers:delete", (_event, customerId) => {
    if (!customerId) {
      throw new Error("Customer id is required");
    }
    run(`DELETE FROM customers WHERE id = ?`, [customerId]);
    return {
      success: true,
      message: "Customer deleted successfully",
      customerId,
    };
  }
  );

  ipcMain.handle("licenses:generate", async (_event, licenseForm) => {
    if (
      !String(licenseForm.machineId || "").trim() ||
      !String(licenseForm.tallyLicense || "").trim() ||
      !licenseForm.startDate ||
      !licenseForm.endDate
    ) {
      throw new Error("All license fields are required");
    }

    if (licenseForm.endDate < licenseForm.startDate) {
      throw new Error("End date must be after start date");
    }

    return generateSignedLicense(licenseForm);
  });

  ipcMain.handle("licenses:create", async (_event, license) => {
    const createdAt = nowIso();
    const status = getLicenseStatus(license.endDate);
    let linkedPartner = null;

    if (license.partnerId) {
      linkedPartner = allRows(
        `
          SELECT
            agents.id AS partnerId,
            agents.partner_id AS partnerCode,
            agents.name AS partnerName,
            agents.firm_name AS partnerFirmName,
            agents.support_contacts AS partnerSupportContacts
          FROM agents
          WHERE agents.id = ?
          LIMIT 1
        `,
        [Number(license.partnerId)]
      )[0];
    }

    if (!linkedPartner && license.requestId) {
      linkedPartner = allRows(
        `
          SELECT
            agents.id AS partnerId,
            agents.partner_id AS partnerCode,
            agents.name AS partnerName,
            agents.firm_name AS partnerFirmName,
            agents.support_contacts AS partnerSupportContacts
          FROM activation_requests
          LEFT JOIN agents ON agents.id = activation_requests.partner_id
          WHERE activation_requests.id = ?
          LIMIT 1
        `,
        [Number(license.requestId)]
      )[0];
    }

    if (!linkedPartner) {
      linkedPartner = allRows(
        `
          SELECT
            agents.id AS partnerId,
            agents.partner_id AS partnerCode,
            agents.name AS partnerName,
            agents.firm_name AS partnerFirmName,
            agents.support_contacts AS partnerSupportContacts
          FROM customers
          LEFT JOIN agents ON agents.id = customers.agent_id
          WHERE customers.id = ?
          LIMIT 1
        `,
        [Number(license.customerId)]
      )[0];
    }

    const finalLicense = await generateSignedLicense({
      ...license,
      partnerCode: linkedPartner?.partnerCode || "",
      partnerName: linkedPartner?.partnerName || "",
      partnerFirmName: linkedPartner?.partnerFirmName || "",
      partnerSupportContacts: linkedPartner?.partnerSupportContacts || "",
    });

    run(
      `
        INSERT INTO licenses (
          customer_id, partner_id, partner_code, partner_name, license_number, machine_id, tally_license,
          start_date, end_date, license_key, license_json, status, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        Number(license.customerId),
        linkedPartner?.partnerId || null,
        linkedPartner?.partnerCode || "",
        linkedPartner?.partnerName || "",
        finalLicense.payload.licenseNumber,
        finalLicense.payload.machineId,
        finalLicense.payload.tallyLicense,
        finalLicense.payload.startDate,
        finalLicense.payload.endDate,
        finalLicense.licenseKey,
        finalLicense.licenseJson,
        status,
        createdAt,
      ]
    );

    if (linkedPartner?.partnerId) {
      run("UPDATE customers SET agent_id = ? WHERE id = ?", [
        linkedPartner.partnerId,
        Number(license.customerId),
      ]);
    }

    if (license.requestId) {
      run(
        "UPDATE activation_requests SET status = ? WHERE id = ?",
        ["Completed", Number(license.requestId)]
      );
    }

    const email = await sendLicenseEmail({
      ...license,
      licenseNumber: finalLicense.payload.licenseNumber,
      machineId: finalLicense.payload.machineId,
      tallyLicense: finalLicense.payload.tallyLicense,
      startDate: finalLicense.payload.startDate,
      endDate: finalLicense.payload.endDate,
      licenseJson: finalLicense.licenseJson,
      partnerName: linkedPartner?.partnerName || "",
      partnerSupportContacts: linkedPartner?.partnerSupportContacts || "",
    });

    return { ok: true, email, generatedLicense: finalLicense };
  });

  ipcMain.handle("licenses:update", (_event, license) => {
    const id = Number(license.id);

    if (!id) {
      throw new Error("Activation id is required");
    }

    const status = getLicenseStatus(license.endDate);

    run(
      `
        UPDATE licenses
        SET
          license_number = ?,
          machine_id = ?,
          tally_license = ?,
          start_date = ?,
          end_date = ?,
          license_key = ?,
          license_json = ?,
          status = ?
        WHERE id = ?
      `,
      [
        String(license.licenseNumber || "").trim(),
        String(license.machineId || "").trim(),
        String(license.tallyLicense || "").trim(),
        license.startDate,
        license.endDate,
        license.licenseKey,
        license.licenseJson,
        status,
        id,
      ]
    );

    return { ok: true };
  });

  ipcMain.handle("activations:list", () =>
    allRows(`
      SELECT
        licenses.id,
        licenses.customer_id AS customerId,
        licenses.partner_id AS partnerDbId,
        licenses.partner_code AS partnerCode,
        licenses.partner_name AS partnerName,
        licenses.license_number AS licenseNumber,
        licenses.machine_id AS machineId,
        licenses.tally_license AS tallyLicense,
        licenses.start_date AS startDate,
        licenses.end_date AS endDate,
        licenses.license_key AS licenseKey,
        licenses.license_json AS licenseJson,
        licenses.status,
        licenses.created_at AS createdAt,
        customers.name AS customerName,
        customers.company AS company,
        agents.firm_name AS partnerFirmName
      FROM licenses
      JOIN customers ON customers.id = licenses.customer_id
      LEFT JOIN agents ON agents.id = customers.agent_id
      ORDER BY licenses.id DESC
    `).map((row) => ({
      ...row,
      status: getLicenseStatus(row.endDate),
    }))
  );

  ipcMain.handle("activation-requests:list", () =>
    allRows(`
      SELECT
        activation_requests.id,
        activation_requests.customer_id AS customerId,
        activation_requests.partner_id AS partnerDbId,
        activation_requests.partner_reference AS partnerReference,
        activation_requests.customer_name AS customerName,
        activation_requests.company,
        activation_requests.email,
        activation_requests.phone,
        activation_requests.license_number AS licenseNumber,
        activation_requests.machine_id AS machineId,
        activation_requests.tally_license AS tallyLicense,
        activation_requests.start_date AS startDate,
        activation_requests.end_date AS endDate,
        activation_requests.source_email AS sourceEmail,
        activation_requests.source_subject AS sourceSubject,
        activation_requests.status,
        activation_requests.created_at AS createdAt,
        agents.partner_id AS partnerCode,
        agents.name AS partnerName,
        agents.firm_name AS partnerFirmName
      FROM activation_requests
      LEFT JOIN agents ON agents.id = activation_requests.partner_id
      WHERE activation_requests.status = 'Pending'
      ORDER BY activation_requests.id DESC
    `)
  );

  ipcMain.handle("activation-requests:check", async () => {
    await processActivationEmails();
    return emailWatchStatus;
  });

  ipcMain.handle("activation-requests:status", () => emailWatchStatus);

  ipcMain.handle("dashboard:get", () => {
    const activations = allRows("SELECT end_date AS endDate FROM licenses");
    const customers = allRows("SELECT COUNT(*) AS count FROM customers")[0]?.count || 0;
    const pendingRequests =
      allRows("SELECT COUNT(*) AS count FROM activation_requests WHERE status = 'Pending'")[0]
        ?.count || 0;
    const active = activations.filter((row) => getLicenseStatus(row.endDate) === "Active").length;
    const expired = activations.length - active;

    return {
      customers,
      licenses: activations.length,
      active,
      expired,
      pendingRequests,
    };
  });
}

function createWindow() {
  splash = new BrowserWindow({
    width: 900,
    height: 520,
    frame: false,
    alwaysOnTop: true,
    transparent: false,
    resizable: false,
    center: true,
    icon: path.join(__dirname, "./new logo.png"),
  });

  splash.loadFile(path.join(__dirname, "splash.html"));

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 720,
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, "./new logo.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL("http://localhost:5174");
  } else {
    mainWindow.loadFile(path.join(process.resourcesPath, "frontend/dist/index.html"));
  }

  mainWindow.once("ready-to-show", () => {
    setTimeout(() => {
      if (splash) splash.close();
      mainWindow.show();
    }, 700);
  });

  mainWindow.on("close", (event) => {
    if (!app.isQuiting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTray() {
  tray = new Tray(path.join(__dirname, "./new logo.png"));

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Open License Admin",
      click: () => {
        mainWindow.show();
        mainWindow.focus();
      },
    },
    {
      label: "Minimize",
      click: () => mainWindow.hide(),
    },
    { type: "separator" },
    {
      label: "Quit",
      click: () => {
        app.isQuiting = true;
        app.quit();
      },
    },
  ]);

  tray.setToolTip("AR Infotech License Admin");
  tray.setContextMenu(contextMenu);
  tray.on("double-click", () => {
    mainWindow.show();
    mainWindow.focus();
  });
}

app.whenReady().then(async () => {
  loadEnvFile();
  await initDatabase();
  registerIpcHandlers();
  createWindow();
  createTray();
  startEmailWatcher();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("window-all-closed", () => {
  // Keep app running in tray on Windows.
});
