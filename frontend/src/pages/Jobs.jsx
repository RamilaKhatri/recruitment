import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_BASE_URL;

function Job() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await fetch(`${API_URL}/api/vacancies`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load jobs.");
        }

        setJobs(data.vacancies || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, []);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p
          role="status"
          className="rounded-xl bg-white px-6 py-4 text-sm text-slate-600 shadow-sm ring-1 ring-slate-200"
        >
          Loading jobs...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-6 py-4 text-sm text-red-700 shadow-sm ring-1 ring-red-200"
        >
          {error}
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:flex sm:items-center sm:justify-between sm:p-8">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Careers
            </p>
            <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">
              Browse Jobs
            </h1>
          </div>

          <button
            onClick={() => navigate("/dashboard")}
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:mt-0"
          >
            Back to Dashboard
          </button>
        </section>

        {jobs.length === 0 ? (
          <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
            <p className="text-sm text-slate-600">No published jobs available.</p>
          </section>
        ) : (
          <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {jobs.map((job) => (
              <article
                key={job.id}
                className="flex flex-col rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
              >
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {job.title}
                  </h2>
                  <p className="text-sm leading-6 text-slate-600">
                    {job.description}
                  </p>

                  <dl className="space-y-2 text-sm">
                    <div className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                      <dt className="font-medium text-slate-500">Location:</dt>
                      <dd className="text-slate-700">{job.location}</dd>
                    </div>
                    <div className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                      <dt className="font-medium text-slate-500">Salary:</dt>
                      <dd className="text-slate-700">
                        {job.salaryRange || "Not specified"}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                      <dt className="font-medium text-slate-500">Employment:</dt>
                      <dd>
                        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200">
                          {job.employmentType}
                        </span>
                      </dd>
                    </div>
                    <div className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                      <dt className="font-medium text-slate-500">Department:</dt>
                      <dd className="text-slate-700">
                        {job.department?.name || "N/A"}
                      </dd>
                    </div>
                  </dl>
                </div>

                <button
                  onClick={() =>
                    navigate("/dashboard", {
                      state: { selectedJobId: job.id }
                    })
                  }
                  className="mt-6 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                  View on Dashboard
                </button>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

export default Job;
