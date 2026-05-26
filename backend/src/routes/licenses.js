const express = require("express");
const { insert, query } = require("../db");
const { asyncHandler } = require("../errors");
const { buildLicenseEmail, sendEmail } = require("../services/emailService");
const { generateSignedLicense, getLicenseStatus } = require("../services/licenseService");

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const rows = await query(`
      SELECT
        licenses.id,
        licenses.customer_id AS customerId,
        licenses.partner_id AS partnerDbId,
        licenses.partner_code AS partnerCode,
        licenses.partner_name AS partnerName,
        licenses.reference_id AS referenceId,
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
        COALESCE(partners.firm_name, '') AS partnerFirmName
      FROM licenses
      JOIN customers ON customers.id = licenses.customer_id
      LEFT JOIN partners ON partners.id = customers.partner_id
      ORDER BY licenses.id DESC
    `);

    res.json(rows.map((row) => ({ ...row, status: getLicenseStatus(row.endDate) })));
  })
);

router.post(
  "/generate",
  asyncHandler(async (req, res) => {
    const licenseForm = req.body || {};
    if (
      !String(licenseForm.machineId || "").trim() ||
      !String(licenseForm.tallyLicense || "").trim() ||
      !licenseForm.startDate ||
      !licenseForm.endDate
    ) {
      res.status(400).json({ error: "All license fields are required" });
      return;
    }

    if (licenseForm.endDate < licenseForm.startDate) {
      res.status(400).json({ error: "End date must be after start date" });
      return;
    }

    res.json(await generateSignedLicense(licenseForm));
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const license = req.body || {};
    const status = getLicenseStatus(license.endDate);

    let [licensePartner] = license.partnerId
      ? await query(
          `
            SELECT
              id AS partnerId,
              partner_code AS partnerCode,
              name AS partnerName,
              firm_name AS partnerFirmName,
              support_contacts AS partnerSupportContacts,
              '' AS referenceId
            FROM partners
            WHERE id = ?
            LIMIT 1
          `,
          [Number(license.partnerId)]
        )
      : [];

    if (!licensePartner && license.requestId) {
      [licensePartner] = await query(
        `
          SELECT
            partners.id AS partnerId,
            partners.partner_code AS partnerCode,
            partners.name AS partnerName,
            partners.firm_name AS partnerFirmName,
            partners.support_contacts AS partnerSupportContacts,
            activation_requests.reference_id AS referenceId
          FROM activation_requests
          LEFT JOIN partners ON partners.id = activation_requests.partner_id
          WHERE activation_requests.id = ?
          LIMIT 1
        `,
        [Number(license.requestId)]
      );
    }

    if (!licensePartner) {
      [licensePartner] = await query(
      `
        SELECT
          partners.id AS partnerId,
          partners.partner_code AS partnerCode,
          partners.name AS partnerName,
          partners.firm_name AS partnerFirmName,
          partners.support_contacts AS partnerSupportContacts,
          '' AS referenceId
        FROM customers
        LEFT JOIN partners ON partners.id = customers.partner_id
        WHERE customers.id = ?
        LIMIT 1
      `,
      [Number(license.customerId)]
      );
    }

    const finalLicense = await generateSignedLicense({
      ...license,
      partnerCode: licensePartner?.partnerCode || "",
      partnerName: licensePartner?.partnerName || "",
      partnerFirmName: licensePartner?.partnerFirmName || "",
      partnerSupportContacts: licensePartner?.partnerSupportContacts || "",
      referenceId: license.referenceId || licensePartner?.referenceId || "",
    });
    const id = await insert(
      `
        INSERT INTO licenses (
          customer_id, partner_id, partner_code, partner_name, reference_id, license_number, machine_id, tally_license,
          start_date, end_date, license_key, license_json, status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        Number(license.customerId),
        licensePartner?.partnerId || null,
        licensePartner?.partnerCode || "",
        licensePartner?.partnerName || "",
        finalLicense.payload.referenceId || "",
        finalLicense.payload.licenseNumber,
        finalLicense.payload.machineId,
        finalLicense.payload.tallyLicense,
        finalLicense.payload.startDate,
        finalLicense.payload.endDate,
        finalLicense.licenseKey,
        finalLicense.licenseJson,
        status,
      ]
    );

    if (licensePartner?.partnerId) {
      await query("UPDATE customers SET partner_id = ? WHERE id = ?", [
        licensePartner.partnerId,
        Number(license.customerId),
      ]);
    }

    if (license.requestId) {
      await query("UPDATE activation_requests SET status = 'Completed' WHERE id = ?", [
        Number(license.requestId),
      ]);
    }

    const customers = await query(
      `
        SELECT
          customers.name,
          customers.company,
          customers.email
        FROM customers
        WHERE customers.id = ?
        LIMIT 1
      `,
      [Number(license.customerId)]
    );

    let email = { sent: false, error: "Customer email is missing" };
    const customer = customers[0];
    if (customer?.email) {
      const message = buildLicenseEmail({
        to: customer.email,
        customerName: customer.name,
        company: customer.company,
        partnerName: licensePartner?.partnerName,
        partnerFirmName: licensePartner?.partnerFirmName,
        license: {
          ...license,
          licenseNumber: finalLicense.payload.licenseNumber,
          machineId: finalLicense.payload.machineId,
          tallyLicense: finalLicense.payload.tallyLicense,
          startDate: finalLicense.payload.startDate,
          endDate: finalLicense.payload.endDate,
          licenseJson: finalLicense.licenseJson,
          partnerSupportContacts: licensePartner?.partnerSupportContacts || "",
        },
      });
      email = await sendEmail({ to: customer.email, message });
    }

    res.status(201).json({ ok: true, id, email, generatedLicense: finalLicense });
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const license = req.body || {};
    const status = getLicenseStatus(license.endDate);
    await query(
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
        Number(req.params.id),
      ]
    );

    res.json({ ok: true });
  })
);

module.exports = router;
