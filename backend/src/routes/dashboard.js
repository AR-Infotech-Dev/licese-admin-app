const express = require("express");
const { query } = require("../db");
const { asyncHandler } = require("../errors");
const { getLicenseStatus } = require("../services/licenseService");

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [customerCount] = await query("SELECT COUNT(*) AS count FROM customers");
    const [pendingCount] = await query("SELECT COUNT(*) AS count FROM activation_requests WHERE status = 'Pending'");
    const activations = await query("SELECT end_date AS endDate FROM licenses");
    const active = activations.filter((row) => getLicenseStatus(row.endDate) === "Active").length;

    res.json({
      customers: customerCount.count || 0,
      licenses: activations.length,
      active,
      expired: activations.length - active,
      pendingRequests: pendingCount.count || 0,
    });
  })
);

module.exports = router;
