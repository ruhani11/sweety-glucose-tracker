import { useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Activity,
  ShieldCheck,
  CalendarDays,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";

  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

    if (
      isRegister &&
      (!form.name.trim() || form.name.trim().length > 100)
    ) {
      return setError("Please enter a valid name.");
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      return setError("Please enter a valid email address.");
    }

    if (!form.password) {
      return setError("Please enter your password.");
    }

    if (
      isRegister &&
      (form.password.length < 8 ||
        new TextEncoder().encode(form.password).length > 72)
    ) {
      return setError(
        "Password must contain at least 8 characters and at most 72 bytes."
      );
    }

    setSubmitting(true);

    try {
      if (isRegister) {
        await register(
          form.name,
          form.email,
          form.password
        );

        navigate("/login", {
          state: {
            message: "Account created successfully. Please sign in.",
          },
        });
      } else {
        await login(form.email, form.password);
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100";

  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-white">

      {/* Brand section */}
      <section className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-teal-900 to-teal-600 p-14 text-white">

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/15 p-3">
            <Activity size={28} />
          </div>

          <div>
            <h1 className="text-3xl font-bold">Sweety</h1>
            <p className="text-sm text-teal-100">
              Blood Glucose Tracker
            </p>
          </div>
        </div>

        <div className="max-w-lg">
          <p className="mb-4 text-sm font-medium uppercase tracking-widest text-teal-200">
            Your glucose journal
          </p>

          <h2 className="text-5xl font-bold leading-tight">
            Track your readings.
            <br />
            Understand your trends.
          </h2>

          <p className="mt-6 text-lg leading-relaxed text-teal-100">
            A simple, organized space to record your glucose
            readings and review your daily and monthly reports.
          </p>

          <div className="mt-10 space-y-5">
            <div className="flex items-center gap-4">
              <CalendarDays size={24} />
              <span>Daily readings and monthly reports</span>
            </div>

            <div className="flex items-center gap-4">
              <Activity size={24} />
              <span>Clear and meaningful glucose trends</span>
            </div>

            <div className="flex items-center gap-4">
              <ShieldCheck size={24} />
              <span>Private, account-specific records</span>
            </div>
          </div>
        </div>

        <p className="text-sm text-teal-100">
          © 2026 Sweety. Blood glucose tracking made simple.
        </p>
      </section>

      {/* Authentication form */}
      <section className="flex items-center justify-center px-6 py-12">

        <div className="w-full max-w-md">

          <div className="mb-8 flex items-center gap-2 text-teal-700 lg:hidden">
            <Activity />
            <span className="text-2xl font-bold">Sweety</span>
          </div>

          <h2 className="text-3xl font-bold text-slate-900">
            {isRegister ? "Create your account" : "Welcome back"}
          </h2>

          <p className="mt-2 mb-8 text-slate-500">
            {isRegister
              ? "Start organizing your glucose readings."
              : "Sign in to access your glucose journal."}
          </p>

          {location.state?.message && !isRegister && (
            <div
              role="status"
              className="mb-5 rounded-xl bg-teal-50 p-4 text-sm text-teal-800"
            >
              {location.state.message}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
            noValidate
          >
            {isRegister && (
              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-medium"
                >
                  Full name
                </label>

                <input
                  id="name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  autoComplete="name"
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete={
                    isRegister
                      ? "new-password"
                      : "current-password"
                  }
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
            </div>

            <button
              disabled={submitting}
              type="submit"
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-700 py-3.5 font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
            >
              {submitting
                ? "Please wait..."
                : isRegister
                  ? "Create account"
                  : "Sign in"}

              <ArrowRight size={18} />
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            {isRegister
              ? "Already have an account? "
              : "Don't have an account? "}

            <Link
              to={isRegister ? "/login" : "/register"}
              className="font-semibold text-teal-700 hover:underline"
            >
              {isRegister ? "Sign in" : "Create account"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}