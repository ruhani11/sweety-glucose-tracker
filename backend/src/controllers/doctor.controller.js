const pool = require("../db/pool");
const { isValidUUID } = require("../utils/reading.validation");

async function getAssignedPatients(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT
          u.id,
          u.name,
          u.email,
          dp.assigned_at
       FROM doctor_patients dp
       JOIN users u ON u.id = dp.patient_id
       WHERE dp.doctor_id = $1
         AND u.role = 'patient'
       ORDER BY u.name ASC`,
      [req.user.id]
    );

    return res.status(200).json({
      patients: result.rows,
    });
  } catch (error) {
    next(error);
  }
}

async function authorizeAssignedPatient(req, res, next) {
  try {
    const { patientId } = req.params;

    if (!isValidUUID(patientId)) {
      return res.status(400).json({
        message: "Invalid patient ID.",
      });
    }

    const result = await pool.query(
      `SELECT u.id
       FROM doctor_patients dp
       JOIN users u ON u.id = dp.patient_id
       WHERE dp.doctor_id = $1
         AND dp.patient_id = $2
         AND u.role = 'patient'`,
      [req.user.id, patientId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Assigned patient not found.",
      });
    }

    req.reportUserId = result.rows[0].id;

    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAssignedPatients,
  authorizeAssignedPatient,
};