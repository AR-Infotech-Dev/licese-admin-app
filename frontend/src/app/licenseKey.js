const LICENSE_SECRET = "AR-INFOTECH-LICENSE-GENERATOR-2026";
const LICENSE_SALT = "ar-infotech-license-salt-v1";

const encoder = new TextEncoder();

const toBase64Url = (bytes) => {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
};

const canonicalize = (value) =>
  JSON.stringify(
    Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = value[key];
        return acc;
      }, {})
  );

const digest = async (value) => {
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return toBase64Url(new Uint8Array(hash));
};

const deriveAesKey = async () => {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(LICENSE_SECRET),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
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
};

export const createLicensePayload = (form) => ({
  version: 1,
  licenseNumber: form.licenseNumber.trim().toUpperCase(),
  startDate: form.startDate,
  endDate: form.endDate,
  tallyLicense: form.tallyLicense.trim().toUpperCase(),
  partnerId: String(form.partnerCode || form.partnerId || "").trim(),
  partnerName: String(form.partnerName || "").trim(),
  partnerFirmName: String(form.partnerFirmName || "").trim(),
  partnerSupportContacts: String(form.partnerSupportContacts || form.supportContacts || "").trim(),
  issuedAt: new Date().toISOString(),
  issuer: "Sathi Connect",
});

export const generateLicenseKey = async (form) => {
  if (!crypto?.subtle) {
    throw new Error("This browser does not support Web Crypto.");
  }

  const payload = createLicensePayload(form);
  const canonicalPayload = canonicalize(payload);
  const aesKey = await deriveAesKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipherBytes = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    aesKey,
    encoder.encode(canonicalPayload)
  );

  const encryptedPayload = toBase64Url(new Uint8Array(cipherBytes));
  const encodedIv = toBase64Url(iv);
  const payloadHash = await digest(canonicalPayload);
  const signature = await digest(`${encodedIv}.${encryptedPayload}.${payloadHash}.${LICENSE_SECRET}`);

  return {
    licenseKey: `${encodedIv}.${encryptedPayload}.${signature}`,
    payload,
    payloadHash,
    signature,
    algorithm: "AES-256-GCM + SHA-256 signature",
  };
};

export const buildLicenseFile = (license) =>
  JSON.stringify(
    {
      type: "AR_INFOTECH_LICENSE",
      algorithm: license.algorithm,
      licenseKey: license.licenseKey,
      payloadHash: license.payloadHash,
      signature: license.signature,
      createdAt: license.payload.issuedAt,
    },
    null,
    2
  );
