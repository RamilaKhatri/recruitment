import { useNavigate } from "react-router-dom";
import ResumeUpload from "../components/ResumeUpload";
import { logoutSession, useAuth } from "../utils/auth";

function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleLogout = async () => {
    await logoutSession();
    navigate("/login", { replace: true });
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Candidate portal
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">
            Candidate Dashboard
          </h1>
          <h2 className="mt-4 text-lg font-semibold text-slate-800">
            Welcome, {user?.name || "Candidate"}!
          </h2>
          <p className="mt-1 text-sm text-slate-600">Email: {user?.email}</p>

          <hr className="my-6 border-slate-200" />

          <ResumeUpload />
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">Quick links</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => navigate("/jobs")}
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Browse Jobs
            </button>

            <button
              onClick={() => navigate("/my-applications")}
              className="inline-flex items-center justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              My Applications
            </button>

            <button
              onClick={() => navigate("/my-offers")}
              className="inline-flex items-center justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              My Offers
            </button>

            <button
              onClick={handleLogout}
              className="inline-flex items-center justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Logout
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

export default Dashboard;
