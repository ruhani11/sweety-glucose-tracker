require("dotenv").config({ quiet: true });

const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

if (
  !process.env.TEST_DATABASE_URL ||
  new URL(process.env.TEST_DATABASE_URL).pathname !==
    "/sweety_test_db"
) {
  throw new Error(
    "A separate sweety_test_db test database is required."
  );
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = "sweety-doctor-tests-only-secret";

const request = require("supertest");
const bcrypt = require("bcrypt");

const app = require("../src/app");
const pool = require("../src/db/pool");

jest.setTimeout(30000);

const suffix = randomUUID();

const password = "TestOnly@123";

const createdUserIds = [];

let patient;
let unassignedPatient;
let doctor;
let patientToken;
let doctorToken;
let readingId;

async function registerPatient(email, requestedRole) {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test Patient",
      email,
      password,
      role: requestedRole,
    });

  if (response.body.user?.id) {
    createdUserIds.push(response.body.user.id);
  }

  expect(response.status).toBe(201);

  return response.body.user;
}

async function login(email) {
  const response = await request(app)
    .post("/api/auth/login")
    .send({ email, password });

  expect(response.status).toBe(200);

  return response.body.token;
}

beforeAll(async () => {
  const schema = fs.readFileSync(
    path.join(__dirname, "../src/db/schema.sql"),
    "utf8"
  );

  await pool.query(schema);

  patient = await registerPatient(
    `patient-${suffix}@example.com`,
    "doctor"
  );

  unassignedPatient = await registerPatient(
    `unassigned-${suffix}@example.com`,
    "patient"
  );

  const passwordHash = await bcrypt.hash(password, 12);

  const doctorResult = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'doctor')
     RETURNING id, email, role`,
    [
      "Test Doctor",
      `doctor-${suffix}@example.com`,
      passwordHash,
    ]
  );

  doctor = doctorResult.rows[0];

  createdUserIds.push(doctor.id);

  await pool.query(
    `INSERT INTO doctor_patients (doctor_id, patient_id)
     VALUES ($1, $2)`,
    [doctor.id, patient.id]
  );

  const result = await pool.query(
    `INSERT INTO readings
       (user_id, reading_date, time_slot, glucose_value)
     VALUES
       ($1, '2024-02-29', 'morning_fasting', 110),
       ($1, '2024-02-29', 'after_lunch', 160),
       ($2, '2024-02-29', 'morning_fasting', 200)
     RETURNING id`,
    [patient.id, unassignedPatient.id]
  );

  readingId = result.rows[0].id;

  patientToken = await login(patient.email);
  doctorToken = await login(doctor.email);
});

afterAll(async () => {
  try {
    if (createdUserIds.length > 0) {
      await pool.query(
        "DELETE FROM users WHERE id = ANY($1::uuid[])",
        [createdUserIds]
      );
    }
  } finally {
    await pool.end();
  }
});

describe("Doctor authorization", () => {
  test("Public registration cannot create a doctor", () => {
    expect(patient.role).toBe("patient");
  });

  test("Doctor can list only assigned patients", async () => {
    const response = await request(app)
      .get("/api/doctor/patients")
      .set("Authorization", `Bearer ${doctorToken}`);

    expect(response.status).toBe(200);

    expect(response.body.patients).toEqual([
      expect.objectContaining({
        id: patient.id,
      }),
    ]);
  });

  test.each([
    ["daily", "2024-02-29"],
    ["month-to-date", "2024-02-29"],
    ["monthly", "2024-03-01"],
  ])(
    "Doctor can view assigned patient %s report",
    async (type, date) => {
      const response = await request(app)
        .get(
          `/api/doctor/patients/${patient.id}/reports/${type}`
        )
        .query({ date })
        .set("Authorization", `Bearer ${doctorToken}`);

      expect(response.status).toBe(200);

      expect(response.body.summary).toEqual({
        highest: 160,
        lowest: 110,
        average: 135,
        count: 2,
      });
    }
  );

  test("Doctor cannot view unassigned patient reports", async () => {
    const response = await request(app)
      .get(
        `/api/doctor/patients/${unassignedPatient.id}/reports/daily`
      )
      .query({ date: "2024-02-29" })
      .set("Authorization", `Bearer ${doctorToken}`);

    expect(response.status).toBe(404);
  });

  test("Patient cannot access doctor endpoints", async () => {
    const response = await request(app)
      .get("/api/doctor/patients")
      .set("Authorization", `Bearer ${patientToken}`);

    expect(response.status).toBe(403);
  });

  test("Doctor cannot access reading CRUD endpoints", async () => {
    const authorization = `Bearer ${doctorToken}`;

    const payload = {
      reading_date: "2024-02-29",
      time_slot: "after_breakfast",
      glucose_value: 130,
    };

    const responses = await Promise.all([
      request(app)
        .get("/api/readings")
        .set("Authorization", authorization),

      request(app)
        .post("/api/readings")
        .set("Authorization", authorization)
        .send(payload),

      request(app)
        .put(`/api/readings/${readingId}`)
        .set("Authorization", authorization)
        .send(payload),

      request(app)
        .delete(`/api/readings/${readingId}`)
        .set("Authorization", authorization),
    ]);

    responses.forEach((response) => {
      expect(response.status).toBe(403);
    });
  });

  test("Doctor cannot access patient-only report endpoints", async () => {
    const response = await request(app)
      .get("/api/reports/daily")
      .set("Authorization", `Bearer ${doctorToken}`);

    expect(response.status).toBe(403);
  });

  test("Doctor endpoints require authentication", async () => {
    const response = await request(app)
      .get("/api/doctor/patients");

    expect(response.status).toBe(401);
  });
});