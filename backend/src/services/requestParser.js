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

function parseRequestContent(content) {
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
    const error = new Error("Request file must include machine id and tally license");
    error.statusCode = 400;
    throw error;
  }

  return {
    customerName,
    company,
    email: getFirstValue(normalized, ["email", "customerEmail"]),
    phone: getFirstValue(normalized, ["phone", "phoneNumber", "mobile", "contact"]),
    partnerReference: getFirstValue(normalized, [
      "partnerId",
      "partnerCode",
      "partnerName",
      "agentId",
      "agentName",
    ]),
    referenceId: getFirstValue(normalized, ["referenceId", "reference", "refId", "ref"]),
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
    tallyLicense,
    startDate: getFirstValue(normalized, ["startDate", "fromDate"]) || null,
    endDate: getFirstValue(normalized, ["endDate", "expiryDate", "toDate"]) || null,
    rawRequest: trimmed,
  };
}

module.exports = {
  parseRequestContent,
};
