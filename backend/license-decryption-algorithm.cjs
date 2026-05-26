const fs = require("fs");
const crypto = require("crypto");

const LICENSE_SECRET = "AR-INFOTECH-LICENSE-GENERATOR-2026";
const LICENSE_SALT = "ar-infotech-license-salt-v1";
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function normalizeTallyLicense(value) {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]/g, "");
}

function normalizeMachineId(value) {
  return String(value || "").trim().toLowerCase();
}

function fromBase64Url(value) {
  let base64 = String(value || "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  while (base64.length % 4) {
    base64 += "=";
  }

  return Buffer.from(base64, "base64");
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
    ["decrypt"]
  );
}

async function decryptAndVerifyLicense({
  licenseFilePath,
  publicKeyPath,
  currentTallyLicense,
  currentMachineId,
}) {
  const license = JSON.parse(fs.readFileSync(licenseFilePath, "utf8"));
  const publicKey = fs.readFileSync(publicKeyPath, "utf8");
  const [encodedIv, encryptedPayload, signature] = license.licenseKey.split(".");

  if (!encodedIv || !encryptedPayload || !signature) {
    throw new Error("Invalid license key format");
  }

  const signData = `${encodedIv}.${encryptedPayload}.${license.payloadHash}`;
  const signatureValid = crypto.verify(
    "sha256",
    Buffer.from(signData, "utf8"),
    publicKey,
    fromBase64Url(signature)
  );

  if (!signatureValid) {
    throw new Error("Invalid license signature");
  }

  const aesKey = await deriveAesKey();
  const decrypted = await crypto.webcrypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: fromBase64Url(encodedIv),
    },
    aesKey,
    fromBase64Url(encryptedPayload)
  );

  const payload = JSON.parse(decoder.decode(decrypted));
  const recalculatedHash = await digest(canonicalize(payload));

  if (recalculatedHash !== license.payloadHash) {
    throw new Error("License payload hash mismatch");
  }

  if (new Date() > new Date(payload.endDate)) {
    throw new Error("License expired");
  }

  if (
    normalizeTallyLicense(payload.tallyLicense) !==
    normalizeTallyLicense(currentTallyLicense)
  ) {
    throw new Error("Invalid Tally license");
  }

  if (!currentMachineId) {
    throw new Error("Current machine id is required");
  }

  if (normalizeMachineId(payload.machineId) !== normalizeMachineId(currentMachineId)) {
    throw new Error("Invalid machine");
  }

  return {
    valid: true,
    payload,
  };
}

module.exports = {
  decryptAndVerifyLicense,
  normalizeMachineId,
  normalizeTallyLicense,
};
