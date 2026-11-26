import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_BASE_URL;

const WITHDRAWABLE_STATUSES = ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED"];

const statusBadgeClass = (status) => {
  if (status === "WITHDRAWN") {
    return "bg-slate-100 text-slate-600 ring-slate-300";
  }

  if (status === "UNDER_REVIEW") {
    return "bg-amber-50 text-amber-700 ring-amber-200";
  }

  if (status === "SHORTLISTED") {
    return "bg-indigo-50 text-indigo-700 ring-indigo-200";
  }

  return "bg-blue-50 text-blue-700 ring-blue-200";
};

function MyApplication() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [withdrawError, setWithdrawError] = useState("");
  const [withdrawSuccess, setWithdrawSuccess] = useState("");

  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchApplications = async () => {
      if (!token) {
        setError("Please login first.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${API_URL}/api/applications/my`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to retrieve applications."
          );
        }

        setApplications(data.applications || []);

      } catch (err) {
        console.error("Applications error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, [token, location.state?.refreshedAt]);

  const handleWithdraw = async (application) => {
    const confirmed = window.confirm(
      `Withdraw your application for ${
        application.jobVacancy?.title || "this job"
      }?`
    );

    if (!confirmed) return;

    setWithdrawError("");
    setWithdrawSuccess("");
    setWithdrawingId(application.id);

    try {
      const response = await fetch(
        `${API_URL}/api/applications/${application.id}/withdraw`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to withdraw application."
        );
      }

      setApplications((current) =>
        current.map((item) =>
          item.id === application.id
            ? { ...item, status: "WITHDRAWN" }
            : item
        )
      );
      setWithdrawSuccess(
        data.message || "Application withdrawn successfully."
      );
    } catch (err) {
      console.error("Withdraw error:", err);
      setWithdrawError(err.message || "Unable to withdraw application.");
    } finally {
      setWithdrawingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:flex sm:items-center sm:justify-between sm:p-8">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Candidate portal
            </p>
            <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">
              My Applications
            </h1>
          </div>

          <button
            onClick={() => navigate("/dashboard")}
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:mt-0"
          >
            Back to Dashboard
          </button>
        </section>

        {loading && (
          <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
            <p
              role="status"
              className="text-sm text-slate-600"
            >
              Loading applications...
            </p>
          </section>
        )}

        {error && (
          <section className="rounded-xl bg-red-50 p-6 shadow-sm ring-1 ring-red-200 sm:p-8">
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          </section>
        )}

        {!loading && !error && applications.length === 0 && (
          <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
            <p className="text-sm text-slate-600">
              You have not applied for any jobs yet.
            </p>
          </section>
        )}

        {withdrawError && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200"
          >
            {withdrawError}
          </div>
        )}

        {withdrawSuccess && (
          <div
            role="status"
            className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-200"
          >
            {withdrawSuccess}
          </div>
        )}

        {!loading && !error && applications.length > 0 && (
          <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-6 py-3 font-medium">
                      Job
                    </th>
                    <th scope="col" className="px-6 py-3 font-medium">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-3 font-medium">
                      Location
                    </th>
                    <th scope="col" className="px-6 py-3 font-medium">
                      Experience
                    </th>
                    <th scope="col" className="px-6 py-3 font-medium">
                      Expected Salary
                    </th>
                    <th scope="col" className="px-6 py-3 font-medium">
                      Applied Date
                    </th>
                    <th scope="col" className="px-6 py-3 font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {applications.map((application) => (
                    <tr key={application.id} className="align-top">
                      <td className="px-6 py-4">
                        <h2 className="font-semibold text-slate-900">
                          {application.jobVacancy?.title || "Job Title"}
                        </h2>
                        {application.resumeUrl && (
                          <a
                            href={application.resumeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                          >
                            View Uploaded Resume
                          </a>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${statusBadgeClass(
                            application.status
                          )}`}
                        >
                          {application.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {application.jobVacancy?.location || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {application.experienceLevel || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {application.expectedSalary || "N/A"}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-slate-700">
                        {application.submittedAt
                          ? new Date(application.submittedAt).toLocaleDateString()
                          : "N/A"}
                      </td>
                      <td className="px-6 py-4">
                        {WITHDRAWABLE_STATUSES.includes(application.status) && (
                          <button
                            type="button"
                            onClick={() => handleWithdraw(application)}
                            disabled={withdrawingId === application.id}
                            className="inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-indigo-300"
                          >
                            {withdrawingId === application.id
                              ? "Withdrawing..."
                              : "Withdraw"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default MyApplication;
