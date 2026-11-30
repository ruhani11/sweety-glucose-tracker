const express = require("express");

const authenticate = require("../middleware/auth.middleware");

const { requireRole } = require("../middleware/auth.middleware");

const {
  getAssignedPatients,
  authorizeAssignedPatient,
} = require("../controllers/doctor.controller");

const {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
} = require("../controllers/report.controller");

const router = express.Router();

router.use(authenticate, requireRole("doctor"));

router.get("/patients", getAssignedPatients);

router.get(
  "/patients/:patientId/reports/daily",
  authorizeAssignedPatient,
  getDailyReport
);

router.get(
  "/patients/:patientId/reports/month-to-date",
  authorizeAssignedPatient,
  getMonthToDateReport
);

router.get(
  "/patients/:patientId/reports/monthly",
  authorizeAssignedPatient,
  getMonthlyReport
);

module.exports = router;