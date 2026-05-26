const express = require("express");
const { insert, query } = require("../db");
const { asyncHandler } = require("../errors");

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const customers = await query(`
      SELECT
        customers.id,
        customers.partner_id AS partnerDbId,
        customers.name,
        customers.company,
        customers.email,
        customers.phone,
        customers.notes,
        customers.created_at AS createdAt,
        partners.partner_code AS partnerCode,
        partners.name AS partnerName,
        partners.firm_name AS partnerFirmName
      FROM customers
      LEFT JOIN partners ON partners.id = customers.partner_id
      ORDER BY customers.id DESC
    `);
    res.json(customers);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const customer = req.body || {};
    const name = String(customer.name || "").trim();
    const company = String(customer.company || "").trim();

    if (!name || !company) {
      res.status(400).json({ error: "Customer name and company are required" });
      return;
    }

    const id = await insert(
      `
        INSERT INTO customers (partner_id, name, company, email, phone, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        customer.partnerId || customer.agentId ? Number(customer.partnerId || customer.agentId) : null,
        name,
        company,
        String(customer.email || "").trim(),
        String(customer.phone || "").trim(),
        String(customer.notes || "").trim(),
      ]
    );

    const rows = await query(
      `
        SELECT
          id,
          partner_id AS partnerDbId,
          name,
          company,
          email,
          phone,
          notes,
          created_at AS createdAt
        FROM customers
        WHERE id = ?
      `,
      [id]
    );
    res.status(201).json(rows[0]);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await query("DELETE FROM customers WHERE id = ?", [Number(req.params.id)]);
    res.json({ success: true, customerId: Number(req.params.id) });
  })
);

module.exports = router;
