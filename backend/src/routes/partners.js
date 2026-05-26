const express = require("express");
const { insert, query } = require("../db");
const { asyncHandler } = require("../errors");
const { buildPartnerWelcomeEmail, sendEmail } = require("../services/emailService");

const router = express.Router();

function getPartnerDateCode(date = new Date()) {
  const year = String(date.getFullYear()).slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function buildPartnerCode(id) {
  return `FSCP-${getPartnerDateCode()}-${String(id).padStart(3, "0")}`;
}

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const partners = await query(`
      SELECT
        id,
        partner_code AS partnerId,
        firm_name AS firmName,
        name,
        email,
        phone,
        support_contacts AS supportContacts,
        address,
        city,
        state,
        gstin,
        tally_partner_type AS tallyPartnerType,
        notes,
        created_at AS createdAt
      FROM partners
      ORDER BY id DESC
    `);
    res.json(partners);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const partner = req.body || {};
    const name = String(partner.name || "").trim();
    const firmName = String(partner.firmName || "").trim();

    if (!name || !firmName) {
      res.status(400).json({ error: "Partner name and firm name are required" });
      return;
    }

    const id = await insert(
      `
        INSERT INTO partners (
          partner_code, firm_name, name, email, phone,
          support_contacts, address, city, state, gstin, tally_partner_type, notes
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        "",
        firmName,
        name,
        String(partner.email || "").trim(),
        String(partner.phone || "").trim(),
        String(partner.supportContacts || "").trim(),
        String(partner.address || "").trim(),
        String(partner.city || "").trim(),
        String(partner.state || "").trim(),
        String(partner.gstin || "").trim().toUpperCase(),
        String(partner.tallyPartnerType || "").trim(),
        String(partner.notes || "").trim(),
      ]
    );

    const partnerCode = buildPartnerCode(id);
    await query("UPDATE partners SET partner_code = ? WHERE id = ?", [partnerCode, id]);
    const saved = await query(
      `
        SELECT
          id,
          partner_code AS partnerId,
          firm_name AS firmName,
          name,
          email,
          phone,
          support_contacts AS supportContacts,
          address,
          city,
          state,
          gstin,
          tally_partner_type AS tallyPartnerType,
          notes,
          created_at AS createdAt
        FROM partners
        WHERE id = ?
      `,
      [id]
    );

    let email = { sent: false, error: "Partner email is missing" };
    if (saved[0]?.email) {
      email = await sendEmail({
        to: saved[0].email,
        message: buildPartnerWelcomeEmail({ partner: saved[0] }),
      });
    }

    res.status(201).json({ ...saved[0], email });
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const partner = req.body || {};
    const id = Number(req.params.id);
    const name = String(partner.name || "").trim();
    const firmName = String(partner.firmName || "").trim();

    if (!id || !name || !firmName) {
      res.status(400).json({ error: "Partner id, name and firm name are required" });
      return;
    }

    await query(
      `
        UPDATE partners
        SET
          firm_name = ?,
          name = ?,
          email = ?,
          phone = ?,
          support_contacts = ?,
          address = ?,
          city = ?,
          state = ?,
          gstin = ?,
          tally_partner_type = ?,
          notes = ?
        WHERE id = ?
      `,
      [
        firmName,
        name,
        String(partner.email || "").trim(),
        String(partner.phone || "").trim(),
        String(partner.supportContacts || "").trim(),
        String(partner.address || "").trim(),
        String(partner.city || "").trim(),
        String(partner.state || "").trim(),
        String(partner.gstin || "").trim().toUpperCase(),
        String(partner.tallyPartnerType || "").trim(),
        String(partner.notes || "").trim(),
        id,
      ]
    );

    const saved = await query(
      `
        SELECT
          id,
          partner_code AS partnerId,
          firm_name AS firmName,
          name,
          email,
          phone,
          support_contacts AS supportContacts,
          address,
          city,
          state,
          gstin,
          tally_partner_type AS tallyPartnerType,
          notes,
          created_at AS createdAt
        FROM partners
        WHERE id = ?
      `,
      [id]
    );
    res.json(saved[0]);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Partner id is required" });
      return;
    }

    await query("UPDATE customers SET partner_id = NULL WHERE partner_id = ?", [id]);
    await query("UPDATE activation_requests SET partner_id = NULL WHERE partner_id = ?", [id]);
    await query("UPDATE licenses SET partner_id = NULL WHERE partner_id = ?", [id]);
    await query("DELETE FROM partners WHERE id = ?", [id]);
    res.json({ success: true, partnerId: id });
  })
);

module.exports = router;
