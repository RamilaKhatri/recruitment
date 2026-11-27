import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from "react-router-dom";

import { getApiUrl } from "./config/api";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Job from "./pages/Jobs";
import MyApplication from "./pages/MyApplication";
import CandidateOffers from "./pages/candidate/CandidateOffers";
import CandidateInterviews from "./pages/candidate/CandidateInterviews";
import MyOnboarding from "./pages/candidate/MyOnboarding";
import Notifications from "./pages/candidate/Notifications";

import CandidateLayout from "./components/CandidateLayout";
import HRLayout from "./components/hr/HRLayout";
import HRDashboard from "./pages/hr/HRDashboard";
import HRApplications from "./pages/hr/HRApplications";
import HRApplicationDetail from "./pages/hr/HRApplicationDetail";
import HRVacancies from "./pages/hr/HRVacancies";
import HRDepartments from "./pages/hr/HRDepartments";
import HRInterviews from "./pages/hr/HRInterviews";
import HROffers from "./pages/hr/HROffers";
import HROnboarding from "./pages/hr/HROnboarding";
import HROnboardingDetail from "./pages/hr/HROnboardingDetail";
import HRReports from "./pages/hr/HRReports";
import HRNotifications from "./pages/hr/HRNotifications";
import HRSettings from "./pages/hr/HRSettings";
import HRHelpSupport from "./pages/hr/HRHelpSupport";
import VacancyForm from "./pages/hr/VacancyForm";

import {
  clearSession,
  refreshSession,
  setSession,
  useAuth
} from "./utils/auth";

function App() {
  const { token, isHR } = useAuth();
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      if (token) {
        try {
          const response = await fetch(getApiUrl("api/auth/me"), {
            headers: { Authorization: `Bearer ${token}` }
          });

          if (!response.ok) {
            const restored = await refreshSession();

            if (!cancelled) {
              if (restored) setSession(restored.token, restored.user);
              else clearSession();
            }

            return;
          }

          const data = await response.json();

          if (!cancelled && data.user) {
            setSession(token, data.user);
          }
        } catch {
          const restored = await refreshSession();

          if (!cancelled) {
            if (restored) setSession(restored.token, restored.user);
            else clearSession();
          }
        } finally {
          if (!cancelled) setCheckingSession(false);
        }

        return;
      }

      const restored = await refreshSession();

      if (!cancelled) {
        if (restored) setSession(restored.token, restored.user);
        setCheckingSession(false);
      }
    };

    restoreSession();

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
    token && !isHR ? (
      <CandidateLayout>{element}</CandidateLayout>
    ) : (
      <Navigate to={token ? roleHome : "/login"} replace />
    );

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
          path="/register"
          element={
            token ? <Navigate to={roleHome} replace /> : <Register />
          }
        />

        <Route
          path="/forgot-password"
          element={token ? <Navigate to={roleHome} replace /> : <ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={token ? <Navigate to={roleHome} replace /> : <ResetPassword />}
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
          path="/my-interviews"
          element={candidateOnly(<CandidateInterviews />)}
        />

        <Route
          path="/my-offers"
          element={candidateOnly(<CandidateOffers />)}
        />

        <Route
          path="/my-onboarding"
          element={candidateOnly(<MyOnboarding />)}
        />

        <Route
          path="/notifications"
          element={candidateOnly(<Notifications />)}
        />

        <Route
          path="/candidate/offers"
          element={candidateOnly(<CandidateOffers />)}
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
          <Route path="interviews" element={<HRInterviews />} />
          <Route path="offers" element={<HROffers />} />
          <Route path="onboarding" element={<HROnboarding />} />
          <Route path="onboarding/:id" element={<HROnboardingDetail />} />
          <Route path="notifications" element={<HRNotifications />} />
          <Route path="settings" element={<HRSettings />} />
          <Route path="help-support" element={<HRHelpSupport />} />
          <Route path="reports" element={<HRReports />} />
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
