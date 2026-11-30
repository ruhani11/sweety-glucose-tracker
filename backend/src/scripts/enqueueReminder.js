require("dotenv").config();

const {
  createRedisConnection,
  createReminderQueue,
} = require("../queues/reminder.queue");

const {
  getToday,
  isValidDate,
} = require("../utils/reading.validation");

async function enqueueReminder() {
  const date = process.argv[2] || getToday();

  if (!isValidDate(date) || date > getToday()) {
    throw new Error("Please enter a valid reminder date.");
  }

  const connection = createRedisConnection();
  const queue = createReminderQueue(connection);

  try {
    const job = await queue.add(
      "daily-reminder",
      { date }
    );

    console.log(`Reminder job queued: ${job.id}`);
    console.log(`Reminder date: ${date}`);
  } finally {
    await queue.close();
    connection.disconnect();
  }
}

enqueueReminder().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});