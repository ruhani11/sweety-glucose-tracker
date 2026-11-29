const express = require("express");
const authenticate = require("../middleware/auth.middleware");

const {
  createReading,
  getReadings,
  updateReading,
  deleteReading,
} = require("../controllers/reading.controller");

const router = express.Router();

router.use(authenticate);

router.post("/", createReading);
router.get("/", getReadings);
router.put("/:id", updateReading);
router.delete("/:id", deleteReading);

module.exports = router;