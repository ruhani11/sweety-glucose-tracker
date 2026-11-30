require("dotenv").config();

const { Worker } = require("bullmq");

const pool = require("../db/pool");

const {
  getToday,
  isValidDate,
} = require("../utils/reading.validation");

const {
  QUEUE_NAME,
  createRedisConnection,
  createReminderQueue,
  jobOptions,
} = require("../queues/reminder.queue");

const connection = createRedisConnection(true);
const queue = createReminderQueue(connection);

async function processReminder(job) {
  if (job.name !== "daily-reminder") {
    throw new Error("Unknown reminder job.");
  }

  const date = job.data.date || getToday();

  if (!isValidDate(date) || date > getToday()) {
    throw new Error("Invalid reminder date.");
  }

  // Generate reminders only for patients, not doctors
  const result = await pool.query(
    `SELECT
       u.id,
       COUNT(r.id)::int AS reading_count
     FROM users u
     LEFT JOIN readings r
       ON r.user_id = u.id
       AND r.reading_date = $1::date
     WHERE u.role = 'patient'
     GROUP BY u.id
     HAVING COUNT(r.id) < 4
     ORDER BY u.id`,
    [date]
  );

  console.log(`Checking glucose reminders for ${date}`);

  for (const user of result.rows) {
    const message =
      `[REMINDER] User ${user.id} has recorded ` +
      `${user.reading_count}/4 readings for ${date}.`;

    await job.log(message);

    console.log(message);
  }

  return {
    date,
    remindersGenerated: result.rowCount,
  };
}

const worker = new Worker(
  QUEUE_NAME,
  processReminder,
  {
    connection,
    concurrency: 1,
  }
);

worker.on("completed", (job, result) => {
  console.log(
    `Reminder job ${job.id} completed:`,
    result
  );
});

worker.on("failed", (job, error) => {
  console.error(
    `Reminder job ${job?.id} failed:`,
    error.message
  );
});

worker.on("error", (error) => {
  console.error("Worker error:", error.message);
});

let shuttingDown = false;

async function shutdown() {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log("Closing reminder worker...");

  try {
    await worker.close();
    await queue.close();
    await pool.end();
  } finally {
    connection.disconnect();
  }
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

async function start() {
  await worker.waitUntilReady();

  const pattern =
    process.env.REMINDER_CRON || "0 21 * * *";

  const tz =
    process.env.APP_TIME_ZONE || "Asia/Kolkata";

  await queue.upsertJobScheduler(
    "daily-glucose-reminder",
    {
      pattern,
      tz,
    },
    {
      name: "daily-reminder",
      data: {},
      opts: jobOptions,
    }
  );

  console.log("BullMQ reminder worker running.");
  console.log(`Daily reminder schedule: ${pattern} (${tz})`);
}

start().catch(async (error) => {
  console.error("Worker startup failed:", error.message);

  process.exitCode = 1;

  await shutdown();
});