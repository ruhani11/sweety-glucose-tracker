import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Activity,
  TrendingUp,
  TrendingDown,
  ClipboardList,
  Plus,
  CalendarDays,
  CheckCircle2,
  Clock,
} from "lucide-react";

import api from "../api/client";
import { useAuth } from "../context/AuthContext";

import {
  TIME_SLOTS,
  getToday,
  formatDate,
} from "../utils/readings";

function StatCard({ label, value, icon: Icon, unit }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">
          {label}
        </span>

        <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700">
          <Icon size={22} />
        </div>
      </div>

      <p className="text-3xl font-bold text-slate-900">
        {value ?? "—"}

        {value !== null && value !== undefined && unit && (
          <span className="ml-2 text-xs font-normal text-slate-500">
            {unit}
          </span>
        )}
      </p>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();

  const [date, setDate] = useState(getToday);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/reports/daily", { params: { date } })
      .then(({ data }) => {
        if (active) setReport(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Unable to load dashboard."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [date]);

  const summary = report?.summary;
  const readings = report?.readings || [];

  function changeDate(event) {
    if (!event.target.value || event.target.value === date) return;

    setLoading(true);
    setError("");
    setDate(event.target.value);
  }

  return (
    <div className="space-y-7">

      {/* Welcome */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Hello, {user?.name?.split(" ")[0]}!
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Here's an overview of your glucose readings.
          </p>
        </div>

        <Link
          to="/readings"
          state={{
            draft: { reading_date: date },
          }}
          className="flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus size={19} />
          Add reading
        </Link>
      </div>

      {/* Date filter */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-100 bg-teal-50 p-5">
        <div className="flex items-center gap-3">
          <CalendarDays className="text-teal-700" />

          <div>
            <p className="text-sm font-semibold text-teal-900">
              Daily overview
            </p>

            <p className="text-sm text-teal-700">
              {formatDate(date)}
            </p>
          </div>
        </div>

        <input
          type="date"
          aria-label="Select dashboard date"
          value={date}
          max={getToday()}
          onChange={changeDate}
          className="rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm"
        />
      </div>

      {error ? (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {error}
        </div>
      ) : loading ? (
        <p className="text-slate-500">Loading your readings...</p>
      ) : (
        <>
          {/* Statistics */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Highest reading"
              value={summary?.highest}
              icon={TrendingUp}
              unit="mg/dL"
            />

            <StatCard
              label="Lowest reading"
              value={summary?.lowest}
              icon={TrendingDown}
              unit="mg/dL"
            />

            <StatCard
              label="Average glucose"
              value={summary?.average?.toFixed(1)}
              icon={Activity}
              unit="mg/dL"
            />

            <StatCard
              label="Readings recorded"
              value={`${summary?.count ?? 0}/4`}
              icon={ClipboardList}
            />
          </div>

          {/* Daily reading slots */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">
                  Daily readings
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Track up to four readings each day.
                </p>
              </div>

              <span className="rounded-full bg-teal-50 px-4 py-2 text-sm font-medium text-teal-700">
                {readings.length} of 4 recorded
              </span>
            </div>

            {readings.length === 0 && (
              <p className="mb-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                No readings recorded for this date. Add your first reading to get started.
              </p>
            )}

            <div className="space-y-3">
              {TIME_SLOTS.map((slot) => {
                const reading = readings.find(
                  (item) => item.time_slot === slot.value
                );

                return (
                  <div
                    key={slot.value}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-slate-50 p-3 text-teal-700">
                        {reading ? (
                          <CheckCircle2 size={22} />
                        ) : (
                          <Clock size={22} />
                        )}
                      </div>

                      <div>
                        <p className="font-medium">{slot.label}</p>

                        <p className="text-xs text-slate-500">
                          {reading ? "Recorded" : "Not recorded"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-5">
                      <div className="text-lg font-bold">
                        {reading ? `${reading.glucose_value} mg/dL` : "—"}
                      </div>

                      <Link
                        to="/readings"
                        state={{
                          draft: reading || {
                            reading_date: date,
                            time_slot: slot.value,
                          },
                        }}
                        className="rounded-lg bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-100"
                      >
                        {reading ? "Edit" : "Add"}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

          </section>
        </>
      )}

      <p className="text-center text-xs text-slate-400">
        Sweety is a recording and reporting tool, not a medical diagnosis service.
      </p>
    </div>
  );
}