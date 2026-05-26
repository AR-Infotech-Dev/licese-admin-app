const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const LICENSE_SECRET = "AR-INFOTECH-LICENSE-GENERATOR-2026";
const LICENSE_SALT = "ar-infotech-license-salt-v1";
const encoder = new TextEncoder();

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
  const configuredPath = process.env.PRIVATE_KEY_PATH || "keys/private.pem";
  const resolvedPath = path.isAbsolute(configuredPath)
    ? configuredPath
    : path.resolve(__dirname, "../../", configuredPath);
  return fs.readFileSync(resolvedPath, "utf8");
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
    referenceId: String(form.referenceId || "").trim(),
    issuedAt: new Date().toISOString(),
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

function getLicenseStatus(endDate) {
  return new Date() > new Date(endDate) ? "Expired" : "Active";
}

module.exports = {
  generateSignedLicense,
  getLicenseStatus,
};
