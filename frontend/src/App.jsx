import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Job from "./pages/Jobs";
import MyApplication from "./pages/MyApplication";

import HRLayout from "./components/hr/HRLayout";
import HRDashboard from "./pages/hr/HRDashboard";
import HRApplications from "./pages/hr/HRApplications";
import HRApplicationDetail from "./pages/hr/HRApplicationDetail";
import HRVacancies from "./pages/hr/HRVacancies";
import HRDepartments from "./pages/hr/HRDepartments";
import VacancyForm from "./pages/hr/VacancyForm";

import { clearSession, setSession, useAuth } from "./utils/auth";

const API_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
)
  .trim()
  .replace(/\/$/, "");

function App() {
  const { token, isHR } = useAuth();
  const [checkingSession, setCheckingSession] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    fetch(`${API_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async (response) => {
        if (!response.ok) {
          if (!cancelled) clearSession();
          return;
        }

        const data = await response.json();

        if (!cancelled && data.user) {
          setSession(token, data.user);
        }
      })
      .catch(() => {
        if (!cancelled) clearSession();
      })
      .finally(() => {
        setCheckingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div
          role="status"
          className="rounded-xl bg-white px-6 py-4 text-sm font-medium text-slate-600 shadow-sm ring-1 ring-slate-200"
        >
          Checking session...
        </div>
      </div>
    );
  }

  const roleHome = isHR ? "/hr/dashboard" : "/dashboard";
  const candidateOnly = (element) =>
    token && !isHR ? element : <Navigate to={token ? roleHome : "/login"} replace />;

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            token ? <Navigate to={roleHome} replace /> : <Login />
          }
        />

        <Route
          path="/dashboard"
          element={candidateOnly(<Dashboard />)}
        />

        <Route path="/jobs" element={candidateOnly(<Job />)} />

        <Route
          path="/my-applications"
          element={candidateOnly(<MyApplication />)}
        />

        <Route
          path="/hr"
          element={
            token && isHR ? (
              <HRLayout />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route
            index
            element={<Navigate to="/hr/dashboard" replace />}
          />
          <Route path="dashboard" element={<HRDashboard />} />
          <Route path="applications" element={<HRApplications />} />
          <Route path="applications/:id" element={<HRApplicationDetail />} />
          <Route path="vacancies" element={<HRVacancies />} />
          <Route path="departments" element={<HRDepartments />} />
          <Route path="vacancies/new" element={<VacancyForm />} />
          <Route path="vacancies/:id/edit" element={<VacancyForm />} />
        </Route>

        <Route
          path="/"
          element={
            <Navigate to={token ? roleHome : "/login"} replace />
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
