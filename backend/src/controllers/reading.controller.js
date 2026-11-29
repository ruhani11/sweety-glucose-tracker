const pool = require("../db/pool");

const {
  TIME_SLOTS,
  isValidDate,
  validateReading,
  isValidUUID,
} = require("../utils/reading.validation");

const READING_COLUMNS = `
  id,
  to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
  time_slot,
  glucose_value,
  created_at,
  updated_at
`;

async function getConflictMessage(userId, date, slot) {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM readings
     WHERE user_id = $1 AND reading_date = $2`,
    [userId, date]
  );

  if (result.rows[0].count >= 4) {
    return "You can add only 4 readings per day.";
  }

  return `You already have an ${TIME_SLOTS[slot]} reading for this date.`;
}

// Add a reading
async function createReading(req, res, next) {
  const body = req.body ?? {};
  const validationError = validateReading(body);

  if (validationError) {
    return res.status(400).json({
      message: validationError,
    });
  }

  const { reading_date, time_slot, glucose_value } = body;

  try {
    const result = await pool.query(
      `INSERT INTO readings
       (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${READING_COLUMNS}`,
      [req.user.id, reading_date, time_slot, glucose_value]
    );

    return res.status(201).json({
      message: "Reading added successfully.",
      reading: result.rows[0],
    });
  } catch (error) {
    if (
      error.code === "23505" &&
      error.constraint === "unique_daily_slot"
    ) {
      try {
        const message = await getConflictMessage(
          req.user.id,
          reading_date,
          time_slot
        );

        return res.status(409).json({ message });
      } catch (dbError) {
        return next(dbError);
      }
    }

    next(error);
  }
}

// View readings with pagination and date filter
async function getReadings(req, res, next) {
  try {
    const date = req.query.date ?? null;

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

    if (date !== null && !isValidDate(date)) {
      return res.status(400).json({
        message: "Please enter a valid date.",
      });
    }

    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 1000000 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        message: "Invalid pagination parameters.",
      });
    }

    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT ${READING_COLUMNS}
       FROM readings
       WHERE user_id = $1
         AND ($2::date IS NULL OR reading_date = $2::date)
       ORDER BY reading_date DESC,
         CASE time_slot
           WHEN 'morning_fasting' THEN 1
           WHEN 'after_breakfast' THEN 2
           WHEN 'after_lunch' THEN 3
           WHEN 'after_dinner' THEN 4
         END,
         id
       LIMIT $3 OFFSET $4`,
      [req.user.id, date, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM readings
       WHERE user_id = $1
         AND ($2::date IS NULL OR reading_date = $2::date)`,
      [req.user.id, date]
    );

    const total = countResult.rows[0].total;

    return res.status(200).json({
      readings: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

// Edit a reading
async function updateReading(req, res, next) {
  const { id } = req.params;
  const body = req.body ?? {};

  if (!isValidUUID(id)) {
    return res.status(400).json({
      message: "Invalid reading ID.",
    });
  }

  const validationError = validateReading(body);

  if (validationError) {
    return res.status(400).json({
      message: validationError,
    });
  }

  const { reading_date, time_slot, glucose_value } = body;

  try {
    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $1,
           time_slot = $2,
           glucose_value = $3,
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING ${READING_COLUMNS}`,
      [reading_date, time_slot, glucose_value, id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Reading not found.",
      });
    }

    return res.status(200).json({
      message: "Reading updated successfully.",
      reading: result.rows[0],
    });
  } catch (error) {
    if (
      error.code === "23505" &&
      error.constraint === "unique_daily_slot"
    ) {
      try {
        const message = await getConflictMessage(
          req.user.id,
          reading_date,
          time_slot
        );

        return res.status(409).json({ message });
      } catch (dbError) {
        return next(dbError);
      }
    }

    next(error);
  }
}

// Delete a reading
async function deleteReading(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidUUID(id)) {
      return res.status(400).json({
        message: "Invalid reading ID.",
      });
    }

    const result = await pool.query(
      `DELETE FROM readings
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Reading not found.",
      });
    }

    return res.status(200).json({
      message: "Reading deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createReading,
  getReadings,
  updateReading,
  deleteReading,
};