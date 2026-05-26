const express = require("express");
const { query } = require("../db");
const { asyncHandler } = require("../errors");
const {
  createActivationRequestFromApp,
  createActivationRequestFromContent,
} = require("../services/activationRequestService");
const { getEmailWatchStatus, processActivationEmails } = require("../services/imapWatcher");

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const requests = await query(`
      SELECT
        activation_requests.id,
        activation_requests.request_type AS requestType,
        activation_requests.request_flag AS requestFlag,
        activation_requests.customer_id AS customerId,
        activation_requests.partner_id AS partnerDbId,
        activation_requests.partner_reference AS partnerReference,
        activation_requests.reference_id AS referenceId,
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
        partners.partner_code AS partnerCode,
        partners.name AS partnerName,
        partners.firm_name AS partnerFirmName
      FROM activation_requests
      LEFT JOIN partners ON partners.id = activation_requests.partner_id
      WHERE activation_requests.status IN ('Pending', 'Flagged')
      ORDER BY activation_requests.id DESC
    `);
    res.json(requests);
  })
);

router.get("/status", (_req, res) => {
  res.json(getEmailWatchStatus());
});

router.post(
  "/check",
  asyncHandler(async (_req, res) => {
    await processActivationEmails();
    res.json(getEmailWatchStatus());
  })
);

router.post(
  "/app",
  asyncHandler(async (req, res) => {
    const result = await createActivationRequestFromApp(req.body || {});
    res.status(201).json({ ok: true, ...result });
  })
);

router.post(
  "/parse",
  asyncHandler(async (req, res) => {
    const result = await createActivationRequestFromContent(req.body?.content || "", req.body || {});
    res.status(result.created ? 201 : 200).json({ ok: true, ...result });
  })
);

module.exports = router;
