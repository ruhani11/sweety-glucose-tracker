require("dotenv").config();

const { Queue } = require("bullmq");
const Redis = require("ioredis");

const QUEUE_NAME = "glucose-reminders";

function createRedisConnection(isWorker = false) {
  if (!process.env.REDIS_URL) {
    throw new Error("REDIS_URL is required.");
  }

  const connection = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: isWorker ? null : 1,
    connectTimeout: 5000,
  });

  connection.on("error", () => {
    console.error("Reminder Redis connection unavailable.");
  });

  return connection;
}

const jobOptions = {
  attempts: 3,

  backoff: {
    type: "exponential",
    delay: 1000,
  },

  removeOnComplete: {
    count: 100,
  },

  removeOnFail: {
    count: 100,
  },
};

function createReminderQueue(connection) {
  return new Queue(QUEUE_NAME, {
    connection,
    defaultJobOptions: jobOptions,
  });
}

module.exports = {
  QUEUE_NAME,
  createRedisConnection,
  createReminderQueue,
  jobOptions,
};