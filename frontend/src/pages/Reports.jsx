import { useEffect, useState } from "react";

import {
  CalendarDays,
  Activity,
  TrendingUp,
  TrendingDown,
  ClipboardList,
  BarChart3,
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import api from "../api/client";

import {
  getToday,
  formatDate,
  getSlotLabel,
} from "../utils/readings";

const REPORT_TYPES = [
  { value: "daily", label: "Daily" },
  { value: "month-to-date", label: "Month-to-date" },
  { value: "monthly", label: "Previous month" },
];

function SummaryCard({ label, value, icon: Icon, unit }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">
          {label}
        </p>

        <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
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

export default function Reports({ patientId = null }) {
  const [type, setType] = useState("daily");
  const [date, setDate] = useState(getToday);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    // Select the correct API endpoint for patient or doctor
    const endpoint = patientId
      ? `/doctor/patients/${encodeURIComponent(patientId)}/reports/${type}`
      : `/reports/${type}`;

    api
      .get(endpoint, {
        params: { date },
      })
      .then(({ data }) => {
        if (active) setReport(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Unable to generate report."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [type, date, patientId]);

  function changeReport(nextType) {
    if (nextType === type) return;

    setLoading(true);
    setError("");
    setType(nextType);
  }

  function changeDate(event) {
    if (!event.target.value || event.target.value === date) {
      return;
    }

    setLoading(true);
    setError("");
    setDate(event.target.value);
  }

  const summary = report?.summary;

  const chartData = (report?.trend || []).map((item) => ({
    ...item,
    timestamp: new Date(
      `${item.reading_date}T00:00:00Z`
    ).getTime(),
  }));

  const startTime = report
    ? new Date(`${report.startDate}T00:00:00Z`).getTime()
    : 0;

  const endTime = report
    ? new Date(`${report.endDate}T00:00:00Z`).getTime()
    : 0;

  function formatChartDate(timestamp) {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(new Date(timestamp));
  }

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          {patientId ? "Patient Glucose Reports" : "Glucose Reports"}
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          {patientId
            ? "Review glucose readings and trends for the selected patient."
            : "Review your readings and understand your glucose trends over time."}
        </p>
      </div>

      {/* Report selection */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

          <div>
            <h2 className="text-lg font-bold">Report period</h2>

            <p className="mt-1 text-sm text-slate-500">
              Select a report type and reference date.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <CalendarDays
              size={20}
              className="text-teal-700"
            />

            <input
              type="date"
              aria-label="Select report date"
              value={date}
              max={getToday()}
              onChange={changeDate}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 rounded-xl bg-slate-100 p-2">

          {REPORT_TYPES.map((item) => (
            <button
              key={item.value}
              onClick={() => changeReport(item.value)}
              aria-pressed={type === item.value}
              className={`flex-1 cursor-pointer rounded-lg px-4 py-3 text-sm font-semibold transition ${
                type === item.value
                  ? "bg-teal-700 text-white shadow-sm"
                  : "text-slate-600 hover:bg-white"
              }`}
            >
              {item.label}
            </button>
          ))}

        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-red-700"
        >
          {error}
        </div>
      ) : loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Generating report...
        </div>
      ) : (
        <>
          {/* Report date range */}
          <div className="flex items-center gap-3 rounded-xl border border-teal-100 bg-teal-50 p-4 text-teal-800">

            <CalendarDays size={22} />

            <div>
              <p className="text-sm font-semibold">
                {REPORT_TYPES.find((item) => item.value === type)?.label} report
              </p>

              <p className="text-sm">
                {report?.startDate === report?.endDate
                  ? formatDate(report?.startDate)
                  : `${formatDate(report?.startDate)} – ${formatDate(report?.endDate)}`}
              </p>
            </div>
          </div>

          {/* Report summary */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <SummaryCard
              label="Highest reading"
              value={summary?.highest}
              icon={TrendingUp}
              unit="mg/dL"
            />

            <SummaryCard
              label="Lowest reading"
              value={summary?.lowest}
              icon={TrendingDown}
              unit="mg/dL"
            />

            <SummaryCard
              label="Average glucose"
              value={summary?.average?.toFixed(1)}
              icon={Activity}
              unit="mg/dL"
            />

            <SummaryCard
              label="Total readings"
              value={summary?.count ?? 0}
              icon={ClipboardList}
            />

          </div>

          {/* Empty state */}
          {summary?.count === 0 ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">

              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <BarChart3 size={30} />
              </div>

              <h2 className="text-lg font-semibold">
                No readings available
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                There are no glucose readings for this period.
                Please select another date.
              </p>
            </section>

          ) : type === "daily" ? (

            /* Daily readings table */

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

              <div className="border-b border-slate-100 p-6">
                <h2 className="text-xl font-bold">
                  Daily readings breakdown
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Individual glucose readings for the selected date.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">

                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-6 py-4 font-medium">
                        Time slot
                      </th>

                      <th className="px-6 py-4 font-medium">
                        Glucose value
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {report?.readings?.map((reading) => (
                      <tr
                        key={reading.id}
                        className="border-t border-slate-100"
                      >
                        <td className="px-6 py-5">
                          {getSlotLabel(reading.time_slot)}
                        </td>

                        <td className="px-6 py-5 font-semibold">
                          {reading.glucose_value} mg/dL
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            </section>

          ) : (

            /* Monthly trend chart */

            <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

              <div className="mb-6 flex items-center justify-between gap-3">

                <div>
                  <h2 className="text-xl font-bold">
                    Glucose trend
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Daily average glucose across the selected period.
                  </p>
                </div>

                <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
                  <Activity size={24} />
                </div>

              </div>

              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">

                  <LineChart
                    data={chartData}
                    margin={{
                      top: 15,
                      right: 20,
                      bottom: 10,
                      left: 10,
                    }}
                  >

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e2e8f0"
                    />

                    <XAxis
                      dataKey="timestamp"
                      type="number"
                      scale="time"
                      domain={[
                        startTime,
                        endTime === startTime
                          ? startTime + 86400000
                          : endTime,
                      ]}
                      tickFormatter={formatChartDate}
                      tick={{ fontSize: 12 }}
                    />

                    <YAxis
                      tick={{ fontSize: 12 }}
                      width={75}
                      unit=" mg/dL"
                    />

                    <Tooltip
                      labelFormatter={formatChartDate}
                      formatter={(value) => [
                        `${Number(value).toFixed(1)} mg/dL`,
                        "Daily average",
                      ]}
                    />

                    <Line
                      type="linear"
                      dataKey="average"
                      stroke="#0f766e"
                      strokeWidth={3}
                      dot={{ r: 5, fill: "#0f766e" }}
                      activeDot={{ r: 7 }}
                    />

                  </LineChart>

                </ResponsiveContainer>
              </div>

              {/* Daily trend data */}
              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left text-sm">

                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Daily average</th>
                      <th className="px-4 py-3">Readings</th>
                    </tr>
                  </thead>

                  <tbody>
                    {report?.trend?.map((item) => (
                      <tr
                        key={item.reading_date}
                        className="border-b border-slate-100"
                      >
                        <td className="px-4 py-4">
                          {formatDate(item.reading_date)}
                        </td>

                        <td className="px-4 py-4 font-semibold">
                          {item.average.toFixed(1)} mg/dL
                        </td>

                        <td className="px-4 py-4">
                          {item.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            </section>
          )}
        </>
      )}

      <p className="text-center text-xs text-slate-400">
        Reports reflect recorded measurements and do not provide medical advice.
      </p>

    </div>
  );
}