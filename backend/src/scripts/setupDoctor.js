require("dotenv").config();

const bcrypt = require("bcrypt");
const pool = require("../db/pool");

async function setupDoctor() {
  const doctorEmail = process.argv[2]?.trim().toLowerCase();
  const patientEmail = process.argv[3]?.trim().toLowerCase();

  const password = process.env.DOCTOR_SETUP_PASSWORD;

  if (!doctorEmail || !patientEmail) {
    throw new Error(
      "Usage: npm run doctor:setup -- doctor@example.com patient@example.com"
    );
  }

  if (
    !password ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    throw new Error("Please set a valid DOCTOR_SETUP_PASSWORD.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const patientResult = await client.query(
      `SELECT id, name
       FROM users
       WHERE email = $1 AND role = 'patient'`,
      [patientEmail]
    );

    if (patientResult.rowCount === 0) {
      throw new Error("Patient account not found.");
    }

    const patient = patientResult.rows[0];

    const existingDoctor = await client.query(
      `SELECT id, name, role
       FROM users
       WHERE email = $1`,
      [doctorEmail]
    );

    let doctor;

    if (existingDoctor.rowCount > 0) {
      doctor = existingDoctor.rows[0];

      if (doctor.role !== "doctor") {
        throw new Error(
          "This email belongs to an existing patient account."
        );
      }
    } else {
      const passwordHash = await bcrypt.hash(password, 12);

      const createdDoctor = await client.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, 'doctor')
         RETURNING id, name, role`,
        ["Demo Doctor", doctorEmail, passwordHash]
      );

      doctor = createdDoctor.rows[0];
    }

    await client.query(
      `INSERT INTO doctor_patients (doctor_id, patient_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [doctor.id, patient.id]
    );

    await client.query("COMMIT");

    console.log("Doctor setup successful.");
    console.log(`Doctor: ${doctorEmail}`);
    console.log(`Assigned patient: ${patient.name}`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

setupDoctor()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });