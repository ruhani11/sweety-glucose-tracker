const TIME_SLOTS = {
  morning_fasting: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};

function getToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIME_ZONE || "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function isValidDate(date) {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    date < "0001-01-01"
  ) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

function validateReading(body = {}) {
  const { reading_date, time_slot, glucose_value } = body;

  if (
    glucose_value === undefined ||
    glucose_value === null ||
    glucose_value === ""
  ) {
    return "Please enter a glucose value.";
  }

  if (
    !Number.isInteger(glucose_value) ||
    glucose_value < 40 ||
    glucose_value > 600
  ) {
    return "Value must be a whole number between 40 and 600 mg/dL.";
  }

  if (!isValidDate(reading_date)) {
    return "Please enter a valid date.";
  }

  if (reading_date > getToday()) {
    return "Date cannot be in the future.";
  }

  if (!Object.hasOwn(TIME_SLOTS, time_slot)) {
    return "Please select a valid time slot.";
  }

  return null;
}

function isValidUUID(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

module.exports = {
  TIME_SLOTS,
  getToday,
  isValidDate,
  validateReading,
  isValidUUID,
};