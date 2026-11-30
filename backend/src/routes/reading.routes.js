const express = require("express");

const authenticate = require("../middleware/auth.middleware");
const { requireRole } = require("../middleware/auth.middleware");

const {
  createReading,
  getReadings,
  updateReading,
  deleteReading,
} = require("../controllers/reading.controller");

const router = express.Router();

// Only authenticated patients can manage readings
router.use(authenticate, requireRole("patient"));

router.post("/", createReading);
router.get("/", getReadings);
router.put("/:id", updateReading);
router.delete("/:id", deleteReading);

module.exports = router;