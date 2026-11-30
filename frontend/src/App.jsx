import { useEffect, useState } from "react";

function App() {
  const [status, setStatus] = useState("Connecting...");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Connection failed");
        }

        return res.json();
      })
      .then(() => setStatus("Backend connected"))
      .catch(() => setStatus("Backend connection failed"));
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="bg-white p-10 rounded-2xl shadow-lg text-center">
        <h1 className="text-4xl font-bold text-teal-600">
          Sweety
        </h1>

        <p className="mt-2 text-slate-500">
          Blood Glucose Tracker
        </p>

        <p className="mt-6 font-medium">{status}</p>
      </div>
    </main>
  );
}

export default App;