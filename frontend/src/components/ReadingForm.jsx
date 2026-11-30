import { useState } from "react";
import { TIME_SLOTS, getToday } from "../utils/readings";

export default function ReadingForm({
  initialReading,
  onSave,
  onCancel,
}) {
  const [form, setForm] = useState({
    reading_date: initialReading?.reading_date || getToday(),
    time_slot: initialReading?.time_slot || "morning_fasting",
    glucose_value: initialReading?.glucose_value ?? "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(initialReading?.id);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.reading_date) {
      return setError("Please select a date.");
    }

    if (form.reading_date > getToday()) {
      return setError("Date cannot be in the future.");
    }

    if (!TIME_SLOTS.some((slot) => slot.value === form.time_slot)) {
      return setError("Please select a valid time slot.");
    }

    if (String(form.glucose_value).trim() === "") {
      return setError("Please enter a glucose value.");
    }

    const value = Number(form.glucose_value);

    if (!Number.isInteger(value) || value < 40 || value > 600) {
      return setError(
        "Value must be a whole number between 40 and 600 mg/dL."
      );
    }

    setSubmitting(true);

    try {
      await onSave({
        reading_date: form.reading_date,
        time_slot: form.time_slot,
        glucose_value: value,
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save reading. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <h2 className="mb-1 text-lg font-bold">
        {isEditing ? "Edit reading" : "Add glucose reading"}
      </h2>

      <p className="mb-5 text-sm text-slate-500">
        Enter your reading in mg/dL.
      </p>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">

        <div>
          <label htmlFor="reading_date" className="mb-2 block text-sm font-medium">
            Date
          </label>

          <input
            id="reading_date"
            type="date"
            name="reading_date"
            max={getToday()}
            value={form.reading_date}
            onChange={handleChange}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="time_slot" className="mb-2 block text-sm font-medium">
            Time slot
          </label>

          <select
            id="time_slot"
            name="time_slot"
            value={form.time_slot}
            onChange={handleChange}
            className={inputClass}
          >
            {TIME_SLOTS.map((slot) => (
              <option key={slot.value} value={slot.value}>
                {slot.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="glucose_value" className="mb-2 block text-sm font-medium">
            Glucose value (mg/dL)
          </label>

          <input
            id="glucose_value"
            type="number"
            name="glucose_value"
            min="40"
            max="600"
            step="1"
            value={form.glucose_value}
            onChange={handleChange}
            placeholder="Enter glucose value"
            className={inputClass}
          />

          <p className="mt-2 text-xs text-slate-400">
            Accepted input: whole numbers from 40 to 600.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 cursor-pointer rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : isEditing
                ? "Update reading"
                : "Save reading"}
          </button>

          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}