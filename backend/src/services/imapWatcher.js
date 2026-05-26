const tls = require("tls");
const net = require("net");
const { createActivationRequestFromContent } = require("./activationRequestService");

let emailWatchTimer;
let emailWatchRunning = false;
const emailWatchStatus = {
  enabled: false,
  running: false,
  lastCheckedAt: null,
  lastError: "",
  lastDebug: "",
  lastScan: { messages: 0, attachments: 0, parsed: 0, created: 0 },
  created: 0,
};

function nowIso() {
  return new Date().toISOString();
}

function getEmailConfig() {
  const host = process.env.EMAIL_IMAP_HOST || process.env.IMAP_HOST;
  const user = process.env.EMAIL_IMAP_USER || process.env.IMAP_USER;
  const password = process.env.EMAIL_IMAP_PASSWORD || process.env.IMAP_PASSWORD;
  return {
    host,
    port: Number(process.env.EMAIL_IMAP_PORT || process.env.IMAP_PORT || 993),
    user,
    password,
    tls: String(process.env.EMAIL_IMAP_TLS || process.env.IMAP_TLS || "true") !== "false",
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
  if (normalized === "base64") return Buffer.from(String(body).replace(/\s/g, ""), "base64").toString("utf8");
  if (normalized === "quoted-printable") return decodeQuotedPrintable(body);
  return String(body || "");
}

function splitMimeParts(raw, boundary) {
  if (!boundary) return [];
  return String(raw)
    .split(`--${boundary}`)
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
    for (const part of splitMimeParts(body, boundary)) collectMimeParts(part, output);
    return output;
  }
  output.push({ headers, body });
  return output;
}

function parseAttachments(rawEmail) {
  const [rawHeaders] = String(rawEmail).split(/\r?\n\r?\n/);
  const headers = parseHeaders(rawHeaders);
  const attachments = [];
  const filenames = [];
  const textBodies = [];

  for (const part of collectMimeParts(rawEmail)) {
    const partHeaders = part.headers;
    const disposition = partHeaders["content-disposition"] || "";
    const partContentType = partHeaders["content-type"] || "";
    const filename = getHeaderParam(disposition, "filename") || getHeaderParam(partContentType, "name");
    if (filename) filenames.push(filename);
    if (!filename && /^text\/plain/i.test(partContentType)) {
      textBodies.push(decodeMimeBody(part.body, partHeaders["content-transfer-encoding"]));
    }
    const normalizedFilename = String(filename || "").toLowerCase();
    const isRequestAttachment =
      normalizedFilename.includes(".req") ||
      normalizedFilename.includes("activation-request") ||
      normalizedFilename.includes("activation_request") ||
      normalizedFilename.includes("license-request") ||
      normalizedFilename.includes("license_request");
    if (filename && isRequestAttachment) {
      attachments.push({ filename, content: decodeMimeBody(part.body, partHeaders["content-transfer-encoding"]) });
    }
  }

  return { headers, attachments, filenames, textBodies };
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
      const options = { host: this.config.host, port: this.config.port, servername: this.config.host };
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
        if (done(this.buffer)) return resolve(this.buffer);
        if (Date.now() - startedAt > timeoutMs) return reject(new Error("IMAP timeout"));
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

function parseSearchUids(response) {
  const line = response.split(/\r?\n/).find((item) => item.startsWith("* SEARCH"));
  if (!line) return [];
  return line.replace("* SEARCH", "").trim().split(/\s+/).filter(Boolean);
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
  return Number.isFinite(length) && length > 0
    ? response.slice(start, start + length)
    : response.slice(start, lastTag).replace(/\r\n\)\r\n$/, "");
}

async function processActivationEmails() {
  const config = getEmailConfig();
  emailWatchStatus.enabled = Boolean(config.host && config.user && config.password);
  if (!emailWatchStatus.enabled || emailWatchRunning) return;
  if (/^smtp\./i.test(config.host)) {
    emailWatchStatus.lastCheckedAt = nowIso();
    emailWatchStatus.lastError = "Use IMAP settings for receiving mail. Gmail IMAP host is imap.gmail.com on port 993.";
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
      searchResponses.push(await client.command(`UID SEARCH UNSEEN SINCE ${sinceDate} SUBJECT ${quoteImap(keyword)}`).catch(() => ""));
    }
    const fallbackResponse = await client.command(`UID SEARCH UNSEEN SINCE ${sinceDate}`).catch(() => "");
    const uids = uniqueValues([...searchResponses.flatMap(parseSearchUids), ...parseSearchUids(fallbackResponse).slice(-25)]);
    let created = 0;
    let attachmentCount = 0;
    let parsedCount = 0;
    const filenames = [];
    const parseErrors = [];

    for (const uid of uids) {
      const rawEmail = parseFetchBody(await client.command(`UID FETCH ${uid} BODY.PEEK[]`));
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
      let createdFromMessage = false;
      for (const attachment of [...parsedEmail.attachments, ...bodyCandidates]) {
        attachmentCount += 1;
        try {
          const result = await createActivationRequestFromContent(attachment.content, {
            from: decodeMimeHeader(parsedEmail.headers.from || ""),
            subject,
            messageId: parsedEmail.headers["message-id"] || `${uid}:${attachment.filename}`,
          });
          parsedCount += 1;
          if (result.created) {
            created += 1;
            createdFromMessage = true;
          }
        } catch (err) {
          parseErrors.push(`${attachment.filename}: ${err.message}`);
        }
      }
      if (createdFromMessage) await client.command(`UID STORE ${uid} +FLAGS (\\Seen)`);
    }

    emailWatchStatus.created += created;
    emailWatchStatus.lastScan = { messages: uids.length, attachments: attachmentCount, parsed: parsedCount, created };
    const filenameDebug = filenames.length ? ` Saw file(s): ${filenames.slice(0, 4).join(", ")}.` : "";
    emailWatchStatus.lastDebug = `Scanned ${uids.length} unread messages, found ${attachmentCount} request attachment(s), parsed ${parsedCount}, created ${created}.${filenameDebug}`;
    emailWatchStatus.lastError = parseErrors.length ? parseErrors.slice(0, 2).join(" | ") : "";
    await client.command("LOGOUT").catch(() => {});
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

function getEmailWatchStatus() {
  const config = getEmailConfig();
  emailWatchStatus.enabled = Boolean(config.host && config.user && config.password);
  return emailWatchStatus;
}

module.exports = {
  getEmailWatchStatus,
  processActivationEmails,
  startEmailWatcher,
};
