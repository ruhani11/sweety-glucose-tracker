const express = require("express");

const authenticate = require("../middleware/auth.middleware");
const { requireRole } = require("../middleware/auth.middleware");

const {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
} = require("../controllers/report.controller");

const router = express.Router();

// Only authenticated patients can access their own reports
router.use(authenticate, requireRole("patient"));

router.get("/daily", getDailyReport);
router.get("/month-to-date", getMonthToDateReport);
router.get("/monthly", getMonthlyReport);

module.exports = router;