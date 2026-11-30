import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
} from "lucide-react";

import api from "../api/client";
import ReadingForm from "../components/ReadingForm";

import {
  formatDate,
  getToday,
  getSlotLabel,
} from "../utils/readings";

export default function Readings() {
  const location = useLocation();

  const [draft, setDraft] = useState(
    location.state?.draft || null
  );

  const [filterDate, setFilterDate] = useState(
    location.state?.draft?.reading_date || ""
  );

  const [readings, setReadings] = useState([]);
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
  });

  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    let active = true;

    api
      .get("/readings", {
        params: {
          page,
          limit: 10,
          ...(filterDate ? { date: filterDate } : {}),
        },
      })
      .then(({ data }) => {
        if (active) {
          setReadings(data.readings);
          setPagination(data.pagination);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Unable to load readings."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filterDate, page, reload]);

  function refresh() {
    setLoading(true);
    setReload((previous) => previous + 1);
  }

  function changeFilter(value) {
    setFilterDate(value);
    setPage(1);
    setLoading(true);
    setError("");
    setReload((previous) => previous + 1);
  }

  function changePage(nextPage) {
    setError("");
    setLoading(true);
    setPage(nextPage);
  }

  async function saveReading(payload) {
    setError("");
    setSuccess("");

    if (draft?.id) {
      await api.put(`/readings/${draft.id}`, payload);
      setSuccess("Reading updated successfully.");
    } else {
      await api.post("/readings", payload);
      setSuccess("Reading added successfully.");
    }

    if (filterDate) {
      setFilterDate(payload.reading_date);
    }

    setDraft(null);
    setPage(1);
    refresh();
  }

  async function deleteReading(reading) {
    if (!window.confirm("Delete this glucose reading?")) {
      return;
    }

    setDeleting(reading.id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/readings/${reading.id}`);

      setSuccess("Reading deleted successfully.");

      if (draft?.id === reading.id) {
        setDraft(null);
      }

      if (readings.length === 1 && page > 1) {
        setPage(page - 1);
      }

      refresh();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete reading."
      );
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            My Readings
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Record and manage your blood glucose measurements.
          </p>
        </div>

        <button
          onClick={() =>
            setDraft({
              reading_date: filterDate || getToday(),
            })
          }
          className="flex cursor-pointer items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white"
        >
          <Plus size={19} />
          Add reading
        </button>
      </div>

      {success && (
        <div
          role="status"
          className="rounded-xl border border-teal-100 bg-teal-50 p-4 text-sm text-teal-800"
        >
          {success}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {draft && (
        <ReadingForm
          key={`${draft.id || "new"}-${draft.reading_date}-${draft.time_slot}`}
          initialReading={draft}
          onSave={saveReading}
          onCancel={() => setDraft(null)}
        />
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Table heading */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">

          <div>
            <h2 className="text-lg font-bold">Reading history</h2>

            <p className="text-sm text-slate-500">
              {pagination.total} recorded readings
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="Filter readings by date"
              value={filterDate}
              max={getToday()}
              onChange={(event) =>
                changeFilter(event.target.value)
              }
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />

            {filterDate && (
              <button
                onClick={() => changeFilter("")}
                className="text-sm font-medium text-teal-700"
              >
                Clear filter
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <p className="p-8 text-center text-slate-500">
            Loading readings...
          </p>
        ) : readings.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <div className="mb-4 rounded-2xl bg-teal-50 p-5 text-teal-700">
              <ClipboardList size={32} />
            </div>

            <h3 className="font-semibold">No readings found</h3>

            <p className="mt-2 text-sm text-slate-500">
              Add a reading or select a different date.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left text-sm">

              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-medium">Date</th>
                  <th className="px-6 py-4 font-medium">Time slot</th>
                  <th className="px-6 py-4 font-medium">Glucose value</th>
                  <th className="px-6 py-4 font-medium">Actions</th>
                </tr>
              </thead>

              <tbody>
                {readings.map((reading) => (
                  <tr
                    key={reading.id}
                    className="border-t border-slate-100 hover:bg-slate-50"
                  >
                    <td className="px-6 py-4">
                      {formatDate(reading.reading_date)}
                    </td>

                    <td className="px-6 py-4">
                      {getSlotLabel(reading.time_slot)}
                    </td>

                    <td className="px-6 py-4 font-semibold">
                      {reading.glucose_value} mg/dL
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex gap-3">
                        <button
                          onClick={() => setDraft(reading)}
                          aria-label={`Edit ${getSlotLabel(reading.time_slot)} reading`}
                          className="rounded-lg bg-teal-50 p-2 text-teal-700 hover:bg-teal-100"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          disabled={deleting === reading.id}
                          onClick={() => deleteReading(reading)}
                          aria-label={`Delete ${getSlotLabel(reading.time_slot)} reading`}
                          className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 p-5">

          <p className="text-sm text-slate-500">
            Page {page} of {Math.max(pagination.totalPages, 1)}
          </p>

          <div className="flex gap-2">

            <button
              aria-label="Previous page"
              disabled={page <= 1 || loading}
              onClick={() => changePage(page - 1)}
              className="rounded-lg border border-slate-200 p-2 disabled:opacity-30"
            >
              <ChevronLeft size={20} />
            </button>

            <button
              aria-label="Next page"
              disabled={page >= pagination.totalPages || loading}
              onClick={() => changePage(page + 1)}
              className="rounded-lg border border-slate-200 p-2 disabled:opacity-30"
            >
              <ChevronRight size={20} />
            </button>

          </div>
        </div>
      </section>
    </div>
  );
}