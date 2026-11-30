import { useEffect, useState } from "react";
import {
  UsersRound,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import api from "../api/client";
import Reports from "./Reports";

export default function DoctorDashboard() {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPatients() {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/doctor/patients");

        if (!active) return;

        const assignedPatients = response.data.patients || [];

        setPatients(assignedPatients);
        setSelectedPatientId(assignedPatients[0]?.id || "");
      } catch (err) {
        if (!active) return;

        setError(
          err.response?.data?.message ||
            "Unable to load assigned patients."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPatients();

    return () => {
      active = false;
    };
  }, []);

  const selectedPatient = patients.find(
    (patient) => patient.id === selectedPatientId
  );

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Doctor Dashboard
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          View glucose reports for your assigned patients.
        </p>
      </div>

      {/* Read-only access notice */}
      <div className="flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-teal-800">
        <ShieldCheck size={22} className="shrink-0" />

        <div>
          <p className="font-semibold">
            Read-only access
          </p>

          <p className="mt-1 text-sm">
            You can view assigned patient reports but cannot
            add, modify or delete their glucose readings.
          </p>
        </div>
      </div>

      {/* Patient selection */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
            <UsersRound size={24} />
          </div>

          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Assigned Patients
            </h2>

            <p className="text-sm text-slate-500">
              {patients.length} patient(s) assigned
            </p>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">
            Loading assigned patients...
          </p>
        ) : error ? (
          <div
            role="alert"
            className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        ) : patients.length === 0 ? (
          <div className="rounded-xl bg-slate-50 p-6 text-center text-slate-500">
            No patients have been assigned to you yet.
          </div>
        ) : (
          <div className="space-y-4">

            <div>
              <label
                htmlFor="patient-select"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Select a patient
              </label>

              <select
                id="patient-select"
                value={selectedPatientId}
                onChange={(event) =>
                  setSelectedPatientId(event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              >
                {patients.map((patient) => (
                  <option
                    key={patient.id}
                    value={patient.id}
                  >
                    {patient.name} — {patient.email}
                  </option>
                ))}
              </select>
            </div>

            {selectedPatient && (
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">

                <div className="rounded-full bg-teal-100 p-3 text-teal-700">
                  <UserRound size={22} />
                </div>

                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {selectedPatient.name}
                  </p>

                  <p className="break-all text-sm text-slate-500">
                    {selectedPatient.email}
                  </p>
                </div>

              </div>
            )}

          </div>
        )}

      </section>

      {/* Selected patient reports */}
      {!loading && !error && selectedPatient && (
        <Reports
          key={selectedPatientId}
          patientId={selectedPatientId}
        />
      )}

    </div>
  );
}