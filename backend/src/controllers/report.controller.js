const pool = require("../db/pool");

const {
  getToday,
  isValidDate,
} = require("../utils/reading.validation");

const {
  getReportCacheKey,
  getCachedReport,
  cacheReport,
} = require("../services/reportCache");

function getDateRange(type, date) {
  if (type === "daily") {
    return {
      startDate: date,
      endDate: date,
    };
  }

  if (type === "month-to-date") {
    return {
      startDate: `${date.slice(0, 7)}-01`,
      endDate: date,
    };
  }

  const previousMonth = new Date(`${date}T00:00:00.000Z`);

  previousMonth.setUTCDate(1);
  previousMonth.setUTCDate(0);

  const endDate = previousMonth.toISOString().slice(0, 10);

  return {
    startDate: `${endDate.slice(0, 7)}-01`,
    endDate,
  };
}

function generateReport(type) {
  return async (req, res, next) => {
    try {
      const date = req.query.date ?? getToday();

      // Patients access their own reports.
      // Doctors access reports of authorized assigned patients.
      const reportUserId = req.reportUserId ?? req.user.id;

      if (!isValidDate(date)) {
        return res.status(400).json({
          message: "Please enter a valid date.",
        });
      }

      if (date > getToday()) {
        return res.status(400).json({
          message: "Date cannot be in the future.",
        });
      }

      if (type === "monthly" && date < "0001-02-01") {
        return res.status(400).json({
          message: "Previous month is outside the supported date range.",
        });
      }

      // Check Redis cache using the report owner's ID
      const cacheKey = await getReportCacheKey(
        reportUserId,
        type,
        date
      );

      const cached = await getCachedReport(cacheKey);

      if (cached) {
        res.setHeader("X-Cache", "HIT");

        return res.status(200).json(cached);
      }

      res.setHeader("X-Cache", cacheKey ? "MISS" : "BYPASS");

      const { startDate, endDate } = getDateRange(type, date);

      const params = [reportUserId, startDate, endDate];

      const summaryResult = await pool.query(
        `SELECT
           MAX(glucose_value) AS highest,
           MIN(glucose_value) AS lowest,
           ROUND(AVG(glucose_value), 1)::float8 AS average,
           COUNT(*)::int AS count
         FROM readings
         WHERE user_id = $1
           AND reading_date BETWEEN $2 AND $3`,
        params
      );

      const summary = summaryResult.rows[0];

      const report = {
        reportType: type,
        selectedDate: date,
        startDate,
        endDate,
        summary,
        message:
          summary.count === 0
            ? "No readings available for this period."
            : "Report generated successfully.",
      };

      if (type === "daily") {
        const readingsResult = await pool.query(
          `SELECT
             id,
             to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
             time_slot,
             glucose_value
           FROM readings
           WHERE user_id = $1
             AND reading_date BETWEEN $2 AND $3
           ORDER BY CASE time_slot
             WHEN 'morning_fasting' THEN 1
             WHEN 'after_breakfast' THEN 2
             WHEN 'after_lunch' THEN 3
             WHEN 'after_dinner' THEN 4
           END`,
          params
        );

        report.readings = readingsResult.rows;
      } else {
        const trendResult = await pool.query(
          `SELECT
             to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
             ROUND(AVG(glucose_value), 1)::float8 AS average,
             COUNT(*)::int AS count
           FROM readings
           WHERE user_id = $1
             AND reading_date BETWEEN $2 AND $3
           GROUP BY reading_date
           ORDER BY reading_date`,
          params
        );

        report.trend = trendResult.rows;
      }

      // Cache generated report
      await cacheReport(cacheKey, report);

      return res.status(200).json(report);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = {
  getDailyReport: generateReport("daily"),
  getMonthToDateReport: generateReport("month-to-date"),
  getMonthlyReport: generateReport("monthly"),
};