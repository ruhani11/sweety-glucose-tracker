const Redis = require("ioredis");
const pool = require("../db/pool");

const enabled =
  process.env.NODE_ENV !== "test" &&
  Boolean(process.env.REDIS_URL);

let redis = null;

if (enabled) {
  redis = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: 1000,
    commandTimeout: 1000,
    retryStrategy: (times) => Math.min(times * 200, 3000),
  });

  redis.on("ready", () => {
    console.log("Redis report cache connected.");
  });

  redis.on("error", () => {
    // Reports continue using PostgreSQL if Redis is unavailable.
  });
}

function isCacheReady() {
  return redis?.status === "ready";
}

async function getReportCacheKey(userId, type, date) {
  if (!isCacheReady()) {
    return null;
  }

  const result = await pool.query(
    "SELECT report_version FROM users WHERE id = $1",
    [userId]
  );

  if (result.rowCount === 0) {
    return null;
  }

  const version = result.rows[0].report_version;

  return `sweety:report:v1:${userId}:${version}:${type}:${date}`;
}

async function getCachedReport(key) {
  if (!key || !isCacheReady()) return null;

  try {
    const result = await redis.get(key);

    return result ? JSON.parse(result) : null;
  } catch {
    return null;
  }
}

async function cacheReport(key, report) {
  if (!key || !isCacheReady()) return;

  try {
    const ttl =
      Number(process.env.REPORT_CACHE_TTL) || 300;

    await redis.set(
      key,
      JSON.stringify(report),
      "EX",
      ttl
    );
  } catch {
    // Redis failure must not prevent report generation.
  }
}

module.exports = {
  getReportCacheKey,
  getCachedReport,
  cacheReport,
};