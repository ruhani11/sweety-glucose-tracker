require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { randomUUID, randomBytes } = require("crypto");
const request = require("supertest");

// Protect the main database from test operations
const testDatabase = process.env.TEST_DATABASE_URL;

if (
  !testDatabase ||
  new URL(testDatabase).pathname !== "/sweety_test_db"
) {
  throw new Error("A separate sweety_test_db database is required.");
}

process.env.DATABASE_URL = testDatabase;
process.env.JWT_SECRET = randomBytes(32).toString("hex");

const app = require("../src/app");
const pool = require("../src/db/pool");

jest.setTimeout(30000);

const password = "TestPass@123";
const date = "2024-03-15";

const slots = [
  "morning_fasting",
  "after_breakfast",
  "after_lunch",
  "after_dinner",
];

let user1;
let user2;
let token1;
let token2;

const createdUserIds = [];

async function createTestUser() {
  const email = `test-${randomUUID()}@example.com`;

  const registration = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test User",
      email,
      password,
    });

  expect(registration.status).toBe(201);

  const user = registration.body.user;
  createdUserIds.push(user.id);

  const login = await request(app)
    .post("/api/auth/login")
    .send({ email, password });

  expect(login.status).toBe(200);

  return {
    user,
    token: login.body.token,
  };
}

function addReading(
  readingDate,
  slot,
  value,
  token = token1
) {
  return request(app)
    .post("/api/readings")
    .set("Authorization", `Bearer ${token}`)
    .send({
      reading_date: readingDate,
      time_slot: slot,
      glucose_value: value,
    });
}

beforeAll(async () => {
  const schema = fs.readFileSync(
    path.join(__dirname, "../src/db/schema.sql"),
    "utf8"
  );

  await pool.query(schema);

  const first = await createTestUser();
  const second = await createTestUser();

  user1 = first.user;
  token1 = first.token;

  user2 = second.user;
  token2 = second.token;
});

beforeEach(async () => {
  await pool.query(
    "DELETE FROM readings WHERE user_id = ANY($1::uuid[])",
    [createdUserIds]
  );
});

afterAll(async () => {
  try {
    await pool.query(
      "DELETE FROM users WHERE id = ANY($1::uuid[])",
      [createdUserIds]
    );
  } finally {
    await pool.end();
  }
});

describe("Authentication", () => {
  test("Login returns a JWT and user information", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: user1.email, password });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeTruthy();
    expect(response.body.user.id).toBe(user1.id);
  });

  test("Rejects duplicate registration", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Duplicate User",
        email: user1.email,
        password,
      });

    expect(response.status).toBe(409);
  });

  test("Rejects invalid password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: user1.email,
        password: "IncorrectPassword",
      });

    expect(response.status).toBe(401);
  });

  test("Password is stored as a bcrypt hash", async () => {
    const response = await pool.query(
      "SELECT password_hash FROM users WHERE id = $1",
      [user1.id]
    );

    const bcrypt = require("bcrypt");
    const hash = response.rows[0].password_hash;

    expect(hash).not.toBe(password);
    expect(await bcrypt.compare(password, hash)).toBe(true);
  });

  test("Protected endpoint rejects missing token", async () => {
    const response = await request(app).get("/api/readings");

    expect(response.status).toBe(401);
  });

  test("Authenticated user can access profile", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token1}`);

    expect(response.status).toBe(200);
    expect(response.body.user.id).toBe(user1.id);
  });
});

describe("Reading CRUD", () => {
  test("Creates, retrieves, updates and deletes a reading", async () => {
    const created = await addReading(date, slots[0], 110);

    expect(created.status).toBe(201);

    const id = created.body.reading.id;

    const listed = await request(app)
      .get("/api/readings")
      .set("Authorization", `Bearer ${token1}`);

    expect(listed.status).toBe(200);
    expect(listed.body.readings).toHaveLength(1);

    const updated = await request(app)
      .put(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${token1}`)
      .send({
        reading_date: date,
        time_slot: slots[0],
        glucose_value: 125,
      });

    expect(updated.status).toBe(200);
    expect(updated.body.reading.glucose_value).toBe(125);

    const deleted = await request(app)
      .delete(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${token1}`);

    expect(deleted.status).toBe(200);

    const final = await request(app)
      .get("/api/readings")
      .set("Authorization", `Bearer ${token1}`);

    expect(final.body.readings).toHaveLength(0);
  });
});

describe("Reading validation", () => {
  test.each([
    ["missing value", date, slots[0], undefined],
    ["below minimum", date, slots[0], 39],
    ["above maximum", date, slots[0], 601],
    ["decimal value", date, slots[0], 110.5],
    ["string value", date, slots[0], "110"],
    ["future date", "2099-12-31", slots[0], 110],
    ["invalid date", "2024-02-30", slots[0], 110],
    ["invalid slot", date, "evening", 110],
  ])(
    "Rejects %s",
    async (label, readingDate, slot, value) => {
      const response = await addReading(
        readingDate,
        slot,
        value
      );

      expect(response.status).toBe(400);
    }
  );

  test("Accepts minimum and maximum boundary values", async () => {
    const minimum = await addReading(date, slots[0], 40);
    const maximum = await addReading(date, slots[1], 600);

    expect(minimum.status).toBe(201);
    expect(maximum.status).toBe(201);
  });

  test("Rejects duplicate daily time slot", async () => {
    await addReading(date, slots[0], 110);

    const response = await addReading(date, slots[0], 125);

    expect(response.status).toBe(409);
  });

  test("Rejects more than four readings per day", async () => {
    for (const slot of slots) {
      const response = await addReading(date, slot, 120);
      expect(response.status).toBe(201);
    }

    const response = await addReading(date, slots[3], 150);

    expect(response.status).toBe(409);
    expect(response.body.message).toContain("only 4 readings");
  });
});

describe("Authorization and pagination", () => {
  test("Prevents access to another user's readings", async () => {
    const created = await addReading(date, slots[0], 110);
    const id = created.body.reading.id;

    const listed = await request(app)
      .get("/api/readings")
      .set("Authorization", `Bearer ${token2}`);

    expect(listed.body.readings).toHaveLength(0);

    const updated = await request(app)
      .put(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${token2}`)
      .send({
        reading_date: date,
        time_slot: slots[0],
        glucose_value: 150,
      });

    expect(updated.status).toBe(404);

    const deleted = await request(app)
      .delete(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${token2}`);

    expect(deleted.status).toBe(404);
  });

  test("Returns correct pagination", async () => {
    for (const slot of slots) {
      await addReading(date, slot, 120);
    }

    const first = await request(app)
      .get("/api/readings?page=1&limit=2")
      .set("Authorization", `Bearer ${token1}`);

    const second = await request(app)
      .get("/api/readings?page=2&limit=2")
      .set("Authorization", `Bearer ${token1}`);

    expect(first.status).toBe(200);
    expect(first.body.readings).toHaveLength(2);
    expect(second.body.readings).toHaveLength(2);
    expect(first.body.pagination.total).toBe(4);
    expect(first.body.pagination.totalPages).toBe(2);

    expect(first.body.readings[0].id).not.toBe(
      second.body.readings[0].id
    );
  });
});

describe("Reports", () => {
  test("Calculates correct daily summary", async () => {
    const values = [110, 145, 160, 135];

    for (let i = 0; i < slots.length; i++) {
      await addReading(date, slots[i], values[i]);
    }

    const response = await request(app)
      .get(`/api/reports/daily?date=${date}`)
      .set("Authorization", `Bearer ${token1}`);

    expect(response.status).toBe(200);

    expect(response.body.summary).toEqual({
      highest: 160,
      lowest: 110,
      average: 137.5,
      count: 4,
    });

    expect(response.body.readings).toHaveLength(4);
  });

  test("Month-to-date report uses correct dates", async () => {
    await addReading("2024-03-01", slots[0], 100);
    await addReading("2024-03-15", slots[0], 150);
    await addReading("2024-03-16", slots[0], 200);

    const response = await request(app)
      .get("/api/reports/month-to-date?date=2024-03-15")
      .set("Authorization", `Bearer ${token1}`);

    expect(response.status).toBe(200);
    expect(response.body.startDate).toBe("2024-03-01");
    expect(response.body.endDate).toBe("2024-03-15");
    expect(response.body.summary.count).toBe(2);
    expect(response.body.summary.average).toBe(125);
  });

  test("Previous monthly report handles leap year", async () => {
    await addReading("2024-02-01", slots[0], 120);
    await addReading("2024-02-29", slots[0], 151);

    const response = await request(app)
      .get("/api/reports/monthly?date=2024-03-15")
      .set("Authorization", `Bearer ${token1}`);

    expect(response.status).toBe(200);
    expect(response.body.startDate).toBe("2024-02-01");
    expect(response.body.endDate).toBe("2024-02-29");

    expect(response.body.summary).toEqual({
      highest: 151,
      lowest: 120,
      average: 135.5,
      count: 2,
    });
  });

  test("Handles empty reports", async () => {
    const response = await request(app)
      .get(`/api/reports/daily?date=${date}`)
      .set("Authorization", `Bearer ${token1}`);

    expect(response.status).toBe(200);

    expect(response.body.summary).toEqual({
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    });

    expect(response.body.readings).toHaveLength(0);
  });

  test("Reports do not expose another user's readings", async () => {
    await addReading(date, slots[0], 110);

    const response = await request(app)
      .get(`/api/reports/daily?date=${date}`)
      .set("Authorization", `Bearer ${token2}`);

    expect(response.status).toBe(200);
    expect(response.body.summary.count).toBe(0);
  });
});