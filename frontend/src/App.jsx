import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import AuthProvider from "./context/AuthProvider";
import { useAuth } from "./context/AuthContext";

import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import Readings from "./pages/Readings";
import Reports from "./pages/Reports";
import DoctorDashboard from "./pages/DoctorDashboard";

import Layout from "./components/Layout";
import RoleRoute from "./components/RoleRoute";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return user ? children : <Navigate to="/login" replace />;
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return user ? (
    <Navigate
      to={user.role === "doctor" ? "/doctor" : "/dashboard"}
      replace
    />
  ) : (
    children
  );
}

function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={user.role === "doctor" ? "/doctor" : "/dashboard"}
      replace
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* Public authentication routes */}

          <Route
            path="/login"
            element={
              <GuestRoute>
                <AuthPage key="login" mode="login" />
              </GuestRoute>
            }
          />

          <Route
            path="/register"
            element={
              <GuestRoute>
                <AuthPage key="register" mode="register" />
              </GuestRoute>
            }
          />

          {/* Protected application layout */}

          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >

            {/* Patient-only routes */}

            <Route element={<RoleRoute role="patient" />}>

              <Route
                path="/dashboard"
                element={<Dashboard />}
              />

              <Route
                path="/readings"
                element={<Readings />}
              />

              <Route
                path="/reports"
                element={<Reports />}
              />

            </Route>

            {/* Doctor-only routes */}

            <Route element={<RoleRoute role="doctor" />}>

              <Route
                path="/doctor"
                element={<DoctorDashboard />}
              />

            </Route>

          </Route>

          {/* Role-based fallback redirect */}

          <Route
            path="*"
            element={<HomeRedirect />}
          />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}