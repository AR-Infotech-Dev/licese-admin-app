const { insert, query } = require("../db");
const { getLicenseStatus } = require("./licenseService");
const { parseRequestContent } = require("./requestParser");

function createHttpError(statusCode, message, details = {}) {
  const error = new Error(message);
  error.statusCode = statusCode;
  Object.assign(error, details);
  return error;
}

function normalizeText(value) {
  return String(value || "").trim();
}

function normalizeRequestType(value) {
  const text = normalizeText(value).toLowerCase();
  return text.includes("renew") ? "Renewal" : "Activation";
}

function isRenewalRequest(value) {
  return normalizeText(value).toLowerCase().includes("renew");
}

function buildRawRequest(request) {
  return JSON.stringify(
    {
      requestType: request.requestType,
      requestFlag: request.requestFlag,
      customerName: request.customerName,
      company: request.company,
      email: request.email,
      phone: request.phone,
      partnerReference: request.partnerReference,
      referenceId: request.referenceId,
      licenseNumber: request.licenseNumber,
      machineId: request.machineId,
      tallyLicense: request.tallyLicense,
      startDate: request.startDate,
      endDate: request.endDate,
      source: request.source,
    },
    null,
    2
  );
}

function normalizeAppRequest(payload) {
  const customerName = normalizeText(payload.customerName || payload.name || payload.clientName);
  const company = normalizeText(payload.company || payload.companyName || payload.businessName) || customerName;
  const machineId = normalizeText(payload.machineId || payload.machineCode || payload.hardwareId);
  const tallyLicense = normalizeText(
    payload.tallyLicense || payload.tallySerial || payload.tallySerialNumber || payload.tallyLicenseNo
  ).toUpperCase();

  if (!customerName || !company || !machineId || !tallyLicense) {
    throw createHttpError(400, "Customer name, company, machine id and tally license are required");
  }

  return {
    requestType: normalizeRequestType(payload.requestType || payload.type),
    requestedRenewal: isRenewalRequest(payload.requestType || payload.type),
    customerName,
    company,
    email: normalizeText(payload.email || payload.customerEmail),
    phone: normalizeText(payload.phone || payload.phoneNumber || payload.mobile),
    partnerReference: normalizeText(
      payload.partnerId || payload.partnerCode || payload.partnerReference || payload.partnerName
    ),
    referenceId: normalizeText(payload.referenceId || payload.reference || payload.refId || payload.ref),
    licenseNumber: normalizeText(payload.licenseNumber || payload.sathiLicense || payload.sathiLicence),
    machineId,
    tallyLicense,
    startDate: payload.startDate || null,
    endDate: payload.endDate || null,
    source: normalizeText(payload.source || "sathi-connect-electron"),
  };
}

async function resolvePartnerId(reference) {
  const value = String(reference || "").trim();
  if (!value) return null;
  const normalizedValue = value.toLowerCase();
  const rows = await query(
    `
      SELECT id
      FROM partners
      WHERE
        lower(coalesce(partner_code, '')) = ?
        OR lower(coalesce(name, '')) = ?
        OR lower(coalesce(firm_name, '')) = ?
        OR lower(coalesce(email, '')) = ?
      ORDER BY id DESC
      LIMIT 1
    `,
    [normalizedValue, normalizedValue, normalizedValue, normalizedValue]
  );
  return rows[0]?.id || null;
}

async function findOrCreateCustomer(request) {
  const partnerId = await resolvePartnerId(request.partnerReference);
  const existing = await query(
    `
      SELECT id
      FROM customers
      WHERE lower(name) = lower(?) AND lower(company) = lower(?)
      ORDER BY id DESC
      LIMIT 1
    `,
    [request.customerName, request.company]
  );

  if (existing[0]?.id) {
    if (partnerId) {
      await query("UPDATE customers SET partner_id = ? WHERE id = ?", [partnerId, existing[0].id]);
    }
    return { customerId: existing[0].id, partnerId };
  }

  const customerId = await insert(
    `
      INSERT INTO customers (partner_id, name, company, email, phone, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    [
      partnerId,
      request.customerName,
      request.company,
      request.email,
      request.phone,
      `Created automatically from ${request.requestType || "activation"} request.`,
    ]
  );

  return { customerId, partnerId };
}

async function getLatestLicense(request) {
  const licenses = await query(
    `
      SELECT
        licenses.id,
        licenses.license_number AS licenseNumber,
        licenses.machine_id AS machineId,
        licenses.tally_license AS tallyLicense,
        licenses.end_date AS endDate,
        licenses.status,
        customers.name AS customerName,
        customers.company
      FROM licenses
      LEFT JOIN customers ON customers.id = licenses.customer_id
      WHERE licenses.tally_license = ?
      ORDER BY licenses.end_date DESC, licenses.id DESC
      LIMIT 1
    `,
    [request.tallyLicense]
  );

  const latest = licenses[0];
  if (!latest) return null;
  return {
    ...latest,
    currentStatus: getLicenseStatus(latest.endDate),
  };
}

async function getPendingRequest(request) {
  const pending = await query(
    `
      SELECT id
      FROM activation_requests
      WHERE
        tally_license = ?
        AND status IN ('Pending', 'Flagged')
        AND request_type = ?
      ORDER BY id DESC
      LIMIT 1
    `,
    [request.tallyLicense, request.requestType]
  );
  return pending[0] || null;
}

async function validateAppRequest(request) {
  const latestLicense = await getLatestLicense(request);
  const isActive = latestLicense?.currentStatus === "Active";
  const isExplicitRenewal = Boolean(request.requestedRenewal || request.requestType === "Renewal");

  if (!isExplicitRenewal && latestLicense && !isActive) {
    request.requestType = "Renewal";
  }

  if (request.requestType === "Activation" && isActive) {
    request.requestFlag = "License already generated and not expired";
    return latestLicense;
  }

  if (request.requestType === "Renewal") {
    if (!latestLicense) {
      throw createHttpError(404, "No generated license found for renewal", {
        code: "LICENSE_NOT_FOUND_FOR_RENEWAL",
      });
    }

    if (isActive) {
      request.requestFlag = "License already generated and not expired";
      return latestLicense;
    }
  }

  const pending = await getPendingRequest(request);
  if (pending?.id) {
    throw createHttpError(409, `${request.requestType} request is already pending`, {
      code: "PENDING_REQUEST_EXISTS",
      requestId: pending.id,
    });
  }

  return latestLicense;
}

async function createPendingRequest(request, source = {}) {
  const linkedIds = await findOrCreateCustomer(request);
  const status = request.requestFlag ? "Flagged" : "Pending";
  const requestId = await insert(
    `
      INSERT INTO activation_requests (
        request_type, request_flag, customer_id, partner_id, partner_reference, reference_id, customer_name, company, email, phone, license_number,
        machine_id, tally_license, start_date, end_date,
        source_email, source_subject, source_message_id, raw_request, status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      request.requestType || "Activation",
      request.requestFlag || "",
      linkedIds.customerId,
      linkedIds.partnerId,
      request.partnerReference,
      request.referenceId || "",
      request.customerName,
      request.company,
      request.email,
      request.phone,
      request.licenseNumber,
      request.machineId,
      request.tallyLicense,
      request.startDate,
      request.endDate,
      source.sourceEmail || source.from || request.source || "",
      source.sourceSubject || source.subject || `${request.requestType || "Activation"} request from Sathi Connect`,
      source.sourceMessageId || source.messageId || "",
      request.rawRequest || buildRawRequest(request),
      status,
    ]
  );

  return { id: requestId, customerId: linkedIds.customerId, status };
}

async function createActivationRequestFromApp(payload = {}) {
  const request = normalizeAppRequest(payload);
  const latestLicense = await validateAppRequest(request);
  const created = await createPendingRequest(request, {
    sourceEmail: request.source,
    sourceSubject: `${request.requestType} request from Sathi Connect`,
    sourceMessageId: normalizeText(payload.requestId || payload.sourceMessageId || payload.messageId),
  });

  return {
    created: true,
    id: created.id,
    customerId: created.customerId,
    requestType: request.requestType,
    status: created.status,
    requestFlag: request.requestFlag || "",
    latestLicense,
  };
}

async function createActivationRequestFromContent(content, source = {}) {
  const request = parseRequestContent(content);
  request.requestType = "Activation";
  request.requestedRenewal = false;
  const messageId = String(source.sourceMessageId || source.messageId || "").trim();

  if (messageId) {
    const duplicate = await query(
      `
        SELECT id
        FROM activation_requests
        WHERE source_message_id = ?
          AND tally_license = ?
          AND status IN ('Pending', 'Flagged')
        LIMIT 1
      `,
      [messageId, request.tallyLicense]
    );
    if (duplicate[0]?.id) {
      return { created: false, id: duplicate[0].id, duplicate: true };
    }
  }

  const latestLicense = await validateAppRequest(request);
  const created = await createPendingRequest(request, {
    ...source,
    sourceMessageId: messageId,
    sourceSubject: source.sourceSubject || source.subject || `${request.requestType} request from email`,
  });

  return {
    created: true,
    id: created.id,
    customerId: created.customerId,
    requestType: request.requestType,
    requestFlag: request.requestFlag || "",
    status: created.status,
    latestLicense,
  };
}

module.exports = {
  createActivationRequestFromApp,
  createActivationRequestFromContent,
  findOrCreateCustomer,
  resolvePartnerId,
};
