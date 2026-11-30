import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, logout } = useAuth();

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-teal-700">
          Sweety Dashboard
        </h1>

        <button
          onClick={logout}
          className="rounded-lg bg-teal-700 px-5 py-2 text-white"
        >
          Logout
        </button>
      </div>

      <div className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold">
          Welcome, {user?.name}!
        </h2>

        <p className="mt-2 text-slate-500">
          You are successfully authenticated.
        </p>
      </div>
    </main>
  );
}