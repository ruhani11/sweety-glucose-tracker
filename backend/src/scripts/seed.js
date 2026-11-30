require("dotenv").config();

const bcrypt = require("bcrypt");
const pool = require("../db/pool");
const { getToday } = require("../utils/reading.validation");

const ACCOUNTS = {
  patient: {
    name: "Demo Patient",
    email: "demo@example.com",
    password: "DemoPass@123",
    role: "patient",
  },
  doctor: {
    name: "Demo Doctor",
    email: "doctor@example.com",
    password: "DoctorPass@123",
    role: "doctor",
  },
  unassigned: {
    name: "Unassigned Patient",
    email: "unassigned-patient@example.com",
    password: "PatientPass@123",
    role: "patient",
  },
};

const SLOTS = [
  "morning_fasting",
  "after_breakfast",
  "after_lunch",
  "after_dinner",
];

async function findOrCreateUser(client, account) {
  const existing = await client.query(
    `SELECT id, name, email, role, password_hash
     FROM users
     WHERE email = $1`,
    [account.email]
  );

  if (existing.rowCount > 0) {
    const user = existing.rows[0];

    if (user.role !== account.role) {
      throw new Error(
        `Existing account has an unexpected role: ${account.email}`
      );
    }

    const passwordMatches = await bcrypt.compare(
      account.password,
      user.password_hash
    );

    if (!passwordMatches) {
      throw new Error(
        `Existing account has a different password: ${account.email}. No password was changed.`
      );
    }

    return user;
  }

  const passwordHash = await bcrypt.hash(account.password, 12);

  const result = await client.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role`,
    [
      account.name,
      account.email,
      passwordHash,
      account.role,
    ]
  );

  return result.rows[0];
}

function getSampleDates() {
  const today = getToday();

  const reference = new Date(`${today}T00:00:00Z`);

  const year = reference.getUTCFullYear();
  const month = reference.getUTCMonth();

  const previousMonthEnd = new Date(
    Date.UTC(year, month, 0)
  );

  const previousMonth = previousMonthEnd
    .toISOString()
    .slice(0, 7);

  const currentMonth = today.slice(0, 7);

  const dates = new Set();

  function addSampleDays(monthPrefix, lastDay) {
    for (let day = 1; day <= lastDay; day += 3) {
      dates.add(
        `${monthPrefix}-${String(day).padStart(2, "0")}`
      );
    }

    dates.add(
      `${monthPrefix}-${String(lastDay).padStart(2, "0")}`
    );
  }

  addSampleDays(
    previousMonth,
    previousMonthEnd.getUTCDate()
  );

  addSampleDays(
    currentMonth,
    reference.getUTCDate()
  );

  return [...dates].sort();
}

async function addSampleReadings(client, userId, dates) {
  const baseValues = [108, 142, 155, 132];

  const variations = [0, 7, -4, 12, -6, 3, 9, -2];

  let insertedCount = 0;

  for (let i = 0; i < dates.length; i++) {
    for (let slot = 0; slot < SLOTS.length; slot++) {
      const glucoseValue =
        baseValues[slot] +
        variations[(i + slot) % variations.length];

      const result = await client.query(
        `INSERT INTO readings (
           user_id,
           reading_date,
           time_slot,
           glucose_value
         )
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot)
         DO NOTHING`,
        [
          userId,
          dates[i],
          SLOTS[slot],
          glucoseValue,
        ]
      );

      insertedCount += result.rowCount;
    }
  }

  return insertedCount;
}

async function seed() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const patient = await findOrCreateUser(
      client,
      ACCOUNTS.patient
    );

    const doctor = await findOrCreateUser(
      client,
      ACCOUNTS.doctor
    );

    const unassignedPatient = await findOrCreateUser(
      client,
      ACCOUNTS.unassigned
    );

    // Assign the demo patient to the demo doctor.
    await client.query(
      `INSERT INTO doctor_patients (doctor_id, patient_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [doctor.id, patient.id]
    );

    // Seed current and previous month data.
    const dates = getSampleDates();

    const patientReadings = await addSampleReadings(
      client,
      patient.id,
      dates
    );

    // Separate patient data for authorization testing.
    const unassignedReadings = await addSampleReadings(
      client,
      unassignedPatient.id,
      [getToday()]
    );

    await client.query("COMMIT");

    console.log("Demo data seeded successfully.");

    console.log(
      `Demo patient: ${patient.email}`
    );

    console.log(
      `Demo doctor: ${doctor.email}`
    );

    console.log(
      `Unassigned patient: ${unassignedPatient.email}`
    );

    console.log(
      `Demo patient readings added: ${patientReadings}`
    );

    console.log(
      `Unassigned patient readings added: ${unassignedReadings}`
    );

    console.log(
      "Demo doctor-patient assignment ready."
    );
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });