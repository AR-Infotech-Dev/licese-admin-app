const fs = require("fs");
const path = require("path");
const os = require("os");
const initSqlJs = require("sql.js");
const mysql = require("mysql2/promise");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

const DEFAULT_SQLITE_PATH = path.join(
  os.homedir(),
  "AppData",
  "Roaming",
  "AR Infotech License Admin",
  "license-admin.sqlite"
);

function usage() {
  console.log(`
Usage:
  npm run import:sqlite -- "C:\\Users\\LOQ\\AppData\\Roaming\\AR Infotech License Admin\\license-admin.sqlite"
  npm run import:sqlite -- "C:\\Users\\LOQ\\Downloads\\bkp_01.sql"

You can also set SQLITE_IMPORT_PATH in backend/.env.
The input can be a sql.js SQLite database file or a SQLite .sql dump.
The MySQL database must already have backend/schema.sql and migrations imported.
`);
}

function normalizeEmpty(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function nullable(value) {
  const text = normalizeEmpty(value);
  return text || null;
}

function dateCode(value) {
  const date = value ? new Date(value) : new Date();
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  const year = String(safe.getFullYear()).slice(-2);
  const month = String(safe.getMonth() + 1).padStart(2, "0");
  const day = String(safe.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function buildPartnerCode(id, createdAt) {
  return `FSCP-${dateCode(createdAt)}-${String(id).padStart(3, "0")}`;
}

function normalizeDateTime(value) {
  if (!value) return new Date().toISOString().slice(0, 19).replace("T", " ");
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return normalizeEmpty(value).replace("T", " ").replace("Z", "").slice(0, 19);
  return date.toISOString().slice(0, 19).replace("T", " ");
}

function normalizeDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return normalizeEmpty(value).slice(0, 10) || null;
  return date.toISOString().slice(0, 10);
}

function sqliteRows(db, sql, params = []) {
  const statement = db.prepare(sql);
  try {
    statement.bind(params);
    const rows = [];
    while (statement.step()) rows.push(statement.getAsObject());
    return rows;
  } finally {
    statement.free();
  }
}

function tableExists(db, tableName) {
  return sqliteRows(
    db,
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1",
    [tableName]
  ).length > 0;
}

function readTable(db, tableName) {
  if (!tableExists(db, tableName)) return [];
  return sqliteRows(db, `SELECT * FROM ${tableName}`);
}

function value(row, keys, fallback = "") {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(row, key) && row[key] !== null && row[key] !== undefined) {
      const text = normalizeEmpty(row[key]);
      if (text) return text;
    }
  }
  return fallback;
}

async function existingIdByPartnerCode(connection, code) {
  if (!code) return null;
  const [rows] = await connection.execute("SELECT id FROM partners WHERE partner_code = ? LIMIT 1", [code]);
  return rows[0]?.id || null;
}

async function existingPartnerByEmail(connection, email) {
  if (!email) return null;
  const [rows] = await connection.execute("SELECT id FROM partners WHERE lower(email) = lower(?) LIMIT 1", [email]);
  return rows[0]?.id || null;
}

async function existingCustomer(connection, name, company) {
  if (!name || !company) return null;
  const [rows] = await connection.execute(
    "SELECT id FROM customers WHERE lower(name) = lower(?) AND lower(company) = lower(?) LIMIT 1",
    [name, company]
  );
  return rows[0]?.id || null;
}

async function importPartners(connection, rows, summary) {
  const map = new Map();

  for (const row of rows) {
    const oldId = Number(row.id);
    const createdAt = normalizeDateTime(value(row, ["created_at", "createdAt"]));
    const name = value(row, ["name", "agent_name", "partner_name"], "Partner");
    const firmName = value(row, ["firm_name", "firmName", "company", "agency"], name);
    const email = value(row, ["email"]);
    const oldCode = value(row, ["partner_id", "partnerId", "partner_code"]);
    const reusableCode = /^FSCP-\d{6}-\d{3}$/i.test(oldCode) ? oldCode.toUpperCase() : "";

    let partnerId = await existingIdByPartnerCode(connection, reusableCode);
    if (!partnerId) partnerId = await existingPartnerByEmail(connection, email);

    if (partnerId) {
      map.set(oldId, partnerId);
      summary.partners.reused += 1;
      continue;
    }

    const [result] = await connection.execute(
      `
        INSERT INTO partners (
          partner_code, firm_name, name, email, phone,
          support_contacts, address, city, state, gstin, tally_partner_type, notes, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        reusableCode || "",
        firmName,
        name,
        nullable(email),
        nullable(value(row, ["phone", "mobile"])),
        nullable(value(row, ["support_contacts", "supportContacts", "support_contact", "supportContact"])),
        nullable(value(row, ["address"])),
        nullable(value(row, ["city"])),
        nullable(value(row, ["state"])),
        nullable(value(row, ["gstin", "gst"])),
        nullable(value(row, ["tally_partner_type", "tallyPartnerType", "partner_type"])),
        nullable(value(row, ["notes", "remark", "remarks"])),
        createdAt,
      ]
    );

    partnerId = result.insertId;
    if (!reusableCode) {
      await connection.execute("UPDATE partners SET partner_code = ? WHERE id = ?", [
        buildPartnerCode(partnerId, createdAt),
        partnerId,
      ]);
    }

    map.set(oldId, partnerId);
    summary.partners.created += 1;
  }

  return map;
}

async function importCustomers(connection, rows, partnerMap, summary) {
  const map = new Map();

  for (const row of rows) {
    const oldId = Number(row.id);
    const name = value(row, ["name", "customer_name", "customerName"]);
    const company = value(row, ["company", "company_name", "firm_name"], name);
    if (!name || !company) {
      summary.customers.skipped += 1;
      continue;
    }

    const oldPartnerId = Number(value(row, ["agent_id", "partner_id", "partnerDbId"], 0));
    const partnerId = partnerMap.get(oldPartnerId) || null;
    let customerId = await existingCustomer(connection, name, company);

    if (customerId) {
      if (partnerId) {
        await connection.execute("UPDATE customers SET partner_id = COALESCE(partner_id, ?) WHERE id = ?", [
          partnerId,
          customerId,
        ]);
      }
      map.set(oldId, customerId);
      summary.customers.reused += 1;
      continue;
    }

    const [result] = await connection.execute(
      `
        INSERT INTO customers (partner_id, name, company, email, phone, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        partnerId,
        name,
        company,
        nullable(value(row, ["email"])),
        nullable(value(row, ["phone", "mobile"])),
        nullable(value(row, ["notes", "remark", "remarks"])),
        normalizeDateTime(value(row, ["created_at", "createdAt"])),
      ]
    );

    map.set(oldId, result.insertId);
    summary.customers.created += 1;
  }

  return map;
}

async function partnerSnapshotForCustomer(connection, customerId) {
  if (!customerId) return {};
  const [rows] = await connection.execute(
    `
      SELECT partners.id, partners.partner_code, partners.name
      FROM customers
      LEFT JOIN partners ON partners.id = customers.partner_id
      WHERE customers.id = ?
      LIMIT 1
    `,
    [customerId]
  );
  const row = rows[0] || {};
  return {
    partnerId: row.id || null,
    partnerCode: row.partner_code || null,
    partnerName: row.name || null,
  };
}

async function importLicenses(connection, rows, customerMap, partnerMap, summary) {
  for (const row of rows) {
    const customerId = customerMap.get(Number(row.customer_id));
    if (!customerId) {
      summary.licenses.skipped += 1;
      continue;
    }

    const licenseNumber = value(row, ["license_number", "licenseNumber"]);
    const machineId = value(row, ["machine_id", "machineId"]);
    const tallyLicense = value(row, ["tally_license", "tallyLicense"]);

    if (!licenseNumber || !machineId || !tallyLicense) {
      summary.licenses.skipped += 1;
      continue;
    }

    const [duplicates] = await connection.execute(
      `
        SELECT id FROM licenses
        WHERE license_number = ? AND machine_id = ? AND tally_license = ?
        LIMIT 1
      `,
      [licenseNumber, machineId, tallyLicense]
    );
    if (duplicates[0]?.id) {
      summary.licenses.reused += 1;
      continue;
    }

    const snapshot = await partnerSnapshotForCustomer(connection, customerId);
    const explicitPartnerId = partnerMap.get(Number(value(row, ["partner_id", "partnerDbId"], 0))) || null;

    await connection.execute(
      `
        INSERT INTO licenses (
          customer_id, partner_id, partner_code, partner_name, license_number, machine_id,
          tally_license, start_date, end_date, license_key, license_json, status, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        customerId,
        explicitPartnerId || snapshot.partnerId || null,
        nullable(value(row, ["partner_code", "partnerCode"], snapshot.partnerCode || "")),
        nullable(value(row, ["partner_name", "partnerName"], snapshot.partnerName || "")),
        licenseNumber,
        machineId,
        tallyLicense,
        normalizeDate(value(row, ["start_date", "startDate"])) || new Date().toISOString().slice(0, 10),
        normalizeDate(value(row, ["end_date", "endDate"])) || new Date().toISOString().slice(0, 10),
        value(row, ["license_key", "licenseKey"], ""),
        value(row, ["license_json", "licenseJson"], "{}"),
        value(row, ["status"], "Active"),
        normalizeDateTime(value(row, ["created_at", "createdAt"])),
      ]
    );

    summary.licenses.created += 1;
  }
}

async function importActivationRequests(connection, rows, customerMap, partnerMap, summary) {
  for (const row of rows) {
    const customerName = value(row, ["customer_name", "customerName"], value(row, ["name"]));
    const company = value(row, ["company", "company_name"], customerName);
    const machineId = value(row, ["machine_id", "machineId"]);
    const tallyLicense = value(row, ["tally_license", "tallyLicense"]);

    if (!customerName || !company || !machineId || !tallyLicense) {
      summary.activationRequests.skipped += 1;
      continue;
    }

    const sourceMessageId = value(row, ["source_message_id", "sourceMessageId"]);
    if (sourceMessageId) {
      const [duplicates] = await connection.execute(
        "SELECT id FROM activation_requests WHERE source_message_id = ? AND machine_id = ? LIMIT 1",
        [sourceMessageId, machineId]
      );
      if (duplicates[0]?.id) {
        summary.activationRequests.reused += 1;
        continue;
      }
    }

    const customerId = customerMap.get(Number(row.customer_id)) || null;
    const partnerId = partnerMap.get(Number(value(row, ["partner_id", "partnerDbId"], 0))) || null;

    await connection.execute(
      `
        INSERT INTO activation_requests (
          request_type, customer_id, partner_id, partner_reference, customer_name, company, email, phone,
          license_number, machine_id, tally_license, start_date, end_date,
          source_email, source_subject, source_message_id, raw_request, status, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        value(row, ["request_type", "requestType", "type"], "Activation"),
        customerId,
        partnerId,
        nullable(value(row, ["partner_reference", "partnerReference", "reference_id", "referenceId"])),
        customerName,
        company,
        nullable(value(row, ["email"])),
        nullable(value(row, ["phone", "mobile"])),
        nullable(value(row, ["license_number", "licenseNumber"])),
        machineId,
        tallyLicense,
        normalizeDate(value(row, ["start_date", "startDate"])),
        normalizeDate(value(row, ["end_date", "endDate"])),
        nullable(value(row, ["source_email", "sourceEmail"])),
        nullable(value(row, ["source_subject", "sourceSubject"])),
        nullable(sourceMessageId),
        value(row, ["raw_request", "rawRequest"], JSON.stringify(row)),
        value(row, ["status"], "Pending"),
        normalizeDateTime(value(row, ["created_at", "createdAt"])),
      ]
    );

    summary.activationRequests.created += 1;
  }
}

async function main() {
  const importPath = process.argv[2] || process.env.SQLITE_IMPORT_PATH || DEFAULT_SQLITE_PATH;

  if (!importPath || !fs.existsSync(importPath)) {
    console.error(`SQLite import file not found: ${importPath}`);
    usage();
    process.exitCode = 1;
    return;
  }

  const SQL = await initSqlJs({
    locateFile: (file) => require.resolve(`sql.js/dist/${file}`),
  });
  const sqliteDb = path.extname(importPath).toLowerCase() === ".sql"
    ? new SQL.Database()
    : new SQL.Database(fs.readFileSync(importPath));

  if (path.extname(importPath).toLowerCase() === ".sql") {
    sqliteDb.exec(fs.readFileSync(importPath, "utf8"));
  }

  const mysqlConfig = {
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "license_admin",
    timezone: "Z",
  };

  const connection = await mysql.createConnection(mysqlConfig);
  const summary = {
    partners: { created: 0, reused: 0, skipped: 0 },
    customers: { created: 0, reused: 0, skipped: 0 },
    licenses: { created: 0, reused: 0, skipped: 0 },
    activationRequests: { created: 0, reused: 0, skipped: 0 },
  };

  try {
    await connection.beginTransaction();

    const agentRows = readTable(sqliteDb, "agents");
    const customerRows = readTable(sqliteDb, "customers");
    const licenseRows = readTable(sqliteDb, "licenses");
    const activationRows = readTable(sqliteDb, "activation_requests");

    console.log(`Importing from: ${importPath}`);
    console.log(
      `Found ${agentRows.length} partner(s), ${customerRows.length} customer(s), ${licenseRows.length} license(s), ${activationRows.length} activation request(s).`
    );

    const partnerMap = await importPartners(connection, agentRows, summary);
    const customerMap = await importCustomers(connection, customerRows, partnerMap, summary);
    await importLicenses(connection, licenseRows, customerMap, partnerMap, summary);
    await importActivationRequests(connection, activationRows, customerMap, partnerMap, summary);

    await connection.commit();
    console.log("Import completed.");
    console.table(summary);
  } catch (error) {
    await connection.rollback();
    console.error("Import failed. No rows were committed.");
    console.error(error);
    process.exitCode = 1;
  } finally {
    sqliteDb.close();
    await connection.end();
  }
}

main();
