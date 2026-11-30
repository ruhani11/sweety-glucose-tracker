import { NavLink, Outlet } from "react-router-dom";

import {
  Activity,
  LayoutDashboard,
  ClipboardList,
  BarChart3,
  LogOut,
  UserRound,
  UsersRound,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const patientNavigation = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "My Readings",
    path: "/readings",
    icon: ClipboardList,
  },
  {
    label: "Reports",
    path: "/reports",
    icon: BarChart3,
  },
];

const doctorNavigation = [
  {
    label: "Assigned Patients",
    path: "/doctor",
    icon: UsersRound,
  },
];

export default function Layout() {
  const { user, logout } = useAuth();

  const isDoctor = user?.role === "doctor";

  const navigation = isDoctor
    ? doctorNavigation
    : patientNavigation;

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-5 lg:flex">

        <div className="mb-10 flex items-center gap-3">
          <div className="rounded-xl bg-teal-700 p-3 text-white">
            <Activity size={24} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-teal-800">
              Sweety
            </h1>

            <p className="text-xs text-slate-500">
              Glucose Tracker
            </p>
          </div>
        </div>

        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          {isDoctor ? "Doctor Workspace" : "Workspace"}
        </p>

        <nav className="space-y-2">
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-600 hover:bg-slate-100"
                }`
              }
            >
              <Icon size={20} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User profile and logout */}
        <div className="mt-auto border-t border-slate-200 pt-5">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-full bg-teal-100 p-3 text-teal-800">
              <UserRound size={20} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user?.name}
              </p>

              <p className="truncate text-xs text-slate-500">
                {user?.email}
              </p>

              <span className="mt-1 inline-block rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700">
                {isDoctor ? "Doctor" : "Patient"}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-600 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 lg:px-8">
          <div>
            <p className="text-xs text-slate-500">
              {isDoctor
                ? "Assigned patient glucose monitoring"
                : "Your personal glucose journal"}
            </p>

            <h2 className="font-semibold text-teal-800">
              Sweety Healthcare
            </h2>
          </div>

          <div className="flex items-center gap-3">

            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700">
              {isDoctor ? "Doctor" : "Patient"}
            </span>

            <span className="text-sm text-slate-600">
              {user?.name}
            </span>

            <button
              onClick={logout}
              aria-label="Logout"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* Mobile navigation */}
        <nav className="flex flex-wrap gap-2 border-b border-slate-200 bg-white p-3 lg:hidden">
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                  isActive
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-500"
                }`
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Main content */}
        <div className="mx-auto max-w-7xl p-5 lg:p-8">
          <Outlet />
        </div>

      </main>
    </div>
  );
}