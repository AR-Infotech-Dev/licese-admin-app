const tls = require("tls");
const net = require("net");
const crypto = require("crypto");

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

function getSmtpConfig() {
  return {
    host: process.env.EMAIL_SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.EMAIL_SMTP_PORT || 465),
    user: process.env.EMAIL_SMTP_USER,
    password: process.env.EMAIL_SMTP_PASSWORD,
    tls: String(process.env.EMAIL_SMTP_TLS || "true") !== "false",
    fromName: process.env.EMAIL_FROM_NAME || "Sathi Connect",
  };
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

function buildLicenseEmail({ to, customerName, company, partnerName, partnerFirmName, license }) {
  const config = getSmtpConfig();
  const boundary = `AR-LICENSE-${Date.now()}-${crypto.randomBytes(8).toString("hex")}`;
  const licenseNumber = String(license.licenseNumber || "license").replace(/[^\w.-]+/g, "_");
  const filename = `${licenseNumber}.lic`;
  const subject = `License Activation - ${company || customerName || license.licenseNumber}`;
  const textBody = [
    `Hello ${customerName || "Customer"},`,
    "",
    "Your license activation has been generated.",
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
    partnerFirmName || partnerName || "FlowupS Sathi Connect",
  ].join("\r\n");

  const headers = [
    `From: "${encodeMailboxName(config.fromName)}" ${quoteAddress(config.user)}`,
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
  if (!to) return { sent: false, error: "Customer email is missing" };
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

module.exports = {
  buildLicenseEmail,
  buildPartnerWelcomeEmail,
  sendEmail,
};
