import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import {
  APPLICATION_STATUSES,
  formatDate,
  getStatusLabel
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

const textLinkClassName =
  "inline-flex items-center rounded text-sm font-semibold text-indigo-600 transition hover:text-indigo-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

const statStyles = {
  vacancies: {
    accent: "from-indigo-500 to-blue-500",
    value: "text-indigo-700"
  },
  published: {
    accent: "from-sky-500 to-cyan-500",
    value: "text-sky-700"
  },
  applications: {
    accent: "from-violet-500 to-indigo-500",
    value: "text-violet-700"
  },
  pending: {
    accent: "from-amber-500 to-orange-500",
    value: "text-amber-700"
  },
  shortlisted: {
    accent: "from-fuchsia-500 to-purple-500",
    value: "text-fuchsia-700"
  },
  hired: {
    accent: "from-emerald-500 to-teal-500",
    value: "text-emerald-700"
  }
};

const statusBarColors = {
  SUBMITTED: "bg-sky-500",
  UNDER_REVIEW: "bg-indigo-500",
  SHORTLISTED: "bg-violet-500",
  INTERVIEW: "bg-amber-500",
  SELECTED: "bg-emerald-500",
  REJECTED: "bg-rose-500",
  WITHDRAWN: "bg-slate-400"
};

const quickActions = [
  {
    label: "Create New Vacancy",
    description: "Post a new role",
    to: "/hr/vacancies/new",
    accent: "bg-indigo-50 text-indigo-700"
  },
  {
    label: "View All Applications",
    description: "Review candidate submissions",
    to: "/hr/applications",
    accent: "bg-sky-50 text-sky-700"
  },
  {
    label: "Manage Vacancies",
    description: "Edit and publish roles",
    to: "/hr/vacancies",
    accent: "bg-violet-50 text-violet-700"
  },
  {
    label: "Manage Departments",
    description: "Organize hiring teams",
    to: "/hr/departments",
    accent: "bg-emerald-50 text-emerald-700"
  }
];

function HRDashboard() {
  const [applications, setApplications] = useState([]);
  const [vacancies, setVacancies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);

    try {
      const [applicationsResponse, vacanciesResponse] = await Promise.all([
        api.get("/admin/applications"),
        api.get("/admin/vacancies")
      ]);

      setApplications(applicationsResponse.data.applications || []);
      setVacancies(vacanciesResponse.data.vacancies || []);
      setError("");
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to load dashboard data.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadDashboard();
    });
  }, [loadDashboard]);

  const statusCounts = useMemo(() => {
    const counts = APPLICATION_STATUSES.reduce((result, status) => {
      result[status] = 0;
      return result;
    }, {});

    applications.forEach((application) => {
      if (counts[application.status] !== undefined) {
        counts[application.status] += 1;
      }
    });

    return counts;
  }, [applications]);

  const totalApplications = applications.length;
  const publishedVacancies = vacancies.filter(
    (vacancy) => vacancy.status === "PUBLISHED"
  ).length;
  const pendingApplications =
    statusCounts.SUBMITTED + statusCounts.UNDER_REVIEW;

  const stats = [
    {
      label: "Total Vacancies",
      value: vacancies.length,
      hint: "All roles",
      tone: "vacancies"
    },
    {
      label: "Published Vacancies",
      value: publishedVacancies,
      hint: "Open for applicants",
      tone: "published"
    },
    {
      label: "Total Applications",
      value: totalApplications,
      hint: "All candidates",
      tone: "applications"
    },
    {
      label: "Pending Applications",
      value: pendingApplications,
      hint: "Submitted + under review",
      tone: "pending"
    },
    {
      label: "Shortlisted Candidates",
      value: statusCounts.SHORTLISTED,
      hint: "Moved forward",
      tone: "shortlisted"
    },
    {
      label: "Hired Candidates",
      value: statusCounts.SELECTED,
      hint: "Selected status",
      tone: "hired"
    }
  ];

  const vacancyApplicationCounts = useMemo(() => {
    const grouped = new Map();

    applications.forEach((application) => {
      if (application.jobVacancyId) {
        grouped.set(
          application.jobVacancyId,
          (grouped.get(application.jobVacancyId) || 0) + 1
        );
      }
    });

    const rows = vacancies.map((vacancy) => ({
      id: vacancy.id,
      title: vacancy.title || "Untitled vacancy",
      department: vacancy.department?.name || "No department",
      count: grouped.get(vacancy.id) || 0
    }));

    return rows.sort((first, second) => second.count - first.count);
  }, [applications, vacancies]);

  const maxVacancyCount = Math.max(
    1,
    ...vacancyApplicationCounts.map((row) => row.count)
  );

  const recentApplications = applications.slice(0, 5);
  const recentVacancies = vacancies.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            HR overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Live recruitment activity across applications and vacancies.
          </p>
        </div>
        <button
          type="button"
          className={secondaryButtonClassName}
          onClick={loadDashboard}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh data"}
        </button>
      </div>

      {loading && (
        <StateMessage
          variant="loading"
          title="Loading dashboard"
          message="Fetching the latest recruitment data."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="Dashboard unavailable"
          message={error}
          action={
            <button
              type="button"
              className={secondaryButtonClassName}
              onClick={loadDashboard}
            >
              Try again
            </button>
          }
        />
      )}

      {!loading && !error && (
        <>
          <section
            className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6"
            aria-label="Recruitment statistics"
          >
            {stats.map((stat) => {
              const tone = statStyles[stat.tone] || statStyles.vacancies;

              return (
                <article
                  className="relative overflow-hidden rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                  key={stat.label}
                >
                  <span
                    className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${tone.accent}`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    {stat.label}
                  </span>
                  <strong
                    className={`mt-3 block text-2xl font-semibold sm:text-3xl ${tone.value}`}
                  >
                    {stat.value}
                  </strong>
                  <span className="mt-1 block text-xs text-slate-400">
                    {stat.hint}
                  </span>
                </article>
              );
            })}
          </section>

          <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Quick actions
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Jump into the most common HR tasks.
              </p>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {quickActions.map((action) => (
                <Link
                  className="group flex items-center gap-3 rounded-lg border border-slate-200 p-4 transition hover:border-indigo-200 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                  key={action.to}
                  to={action.to}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${action.accent}`}
                  >
                    {action.label.charAt(0)}
                  </span>
                  <span className="min-w-0">
                    <strong className="block truncate text-sm font-semibold text-slate-900">
                      {action.label}
                    </strong>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">
                      {action.description}
                    </span>
                  </span>
                  <span
                    className="ml-auto text-indigo-500 transition group-hover:translate-x-0.5"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
              <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Recent applications
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Latest candidate submissions.
                  </p>
                </div>
                <Link className={textLinkClassName} to="/hr/applications">
                  View all
                </Link>
              </div>

              {recentApplications.length === 0 ? (
                <StateMessage
                  title="No applications yet"
                  message="Candidate submissions will appear here."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[40rem] divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Candidate
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Job title
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Applied date
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Status
                        </th>
                        <th
                          className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
                          aria-label="Actions"
                        />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentApplications.map((application) => (
                        <tr
                          className="transition-colors hover:bg-slate-50/70"
                          key={application.id}
                        >
                          <td className="px-5 py-4 font-semibold text-slate-900">
                            {application.candidate?.name || "N/A"}
                          </td>
                          <td className="px-5 py-4 text-slate-700">
                            {application.jobVacancy?.title || "N/A"}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                            {formatDate(application.submittedAt)}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={application.status} />
                          </td>
                          <td className="px-5 py-4 text-right">
                            <Link
                              className={textLinkClassName}
                              to={`/hr/applications/${application.id}`}
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
              <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Recent vacancies
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Newest roles created by HR.
                  </p>
                </div>
                <Link className={textLinkClassName} to="/hr/vacancies">
                  Manage
                </Link>
              </div>

              {recentVacancies.length === 0 ? (
                <StateMessage
                  title="No vacancies yet"
                  message="Create a vacancy to start hiring."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[40rem] divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Job title
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Department
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Location
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentVacancies.map((vacancy) => (
                        <tr
                          className="transition-colors hover:bg-slate-50/70"
                          key={vacancy.id}
                        >
                          <td className="px-5 py-4 font-semibold text-slate-900">
                            {vacancy.title}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {vacancy.department?.name || "N/A"}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {vacancy.location || "N/A"}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={vacancy.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          <section className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                Applications by status
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Distribution of all {totalApplications} applications.
              </p>

              {totalApplications === 0 ? (
                <div className="mt-4">
                  <StateMessage
                    title="No applications to chart"
                    message="Status breakdown will appear once candidates apply."
                  />
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {APPLICATION_STATUSES.map((status) => {
                    const count = statusCounts[status] || 0;
                    const percentage = (count / totalApplications) * 100;

                    return (
                      <div className="flex items-center gap-3" key={status}>
                        <span className="w-32 shrink-0 text-xs font-medium text-slate-600 sm:w-36 sm:text-sm">
                          {getStatusLabel(status)}
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              statusBarColors[status] || "bg-slate-400"
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="w-10 shrink-0 text-right text-sm font-semibold text-slate-700">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                Applications per vacancy
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Application volume by role.
              </p>

              {vacancyApplicationCounts.length === 0 ? (
                <div className="mt-4">
                  <StateMessage
                    title="No vacancies to chart"
                    message="Create a vacancy to see application volume."
                  />
                </div>
              ) : (
                <div className="mt-5 max-h-80 space-y-4 overflow-y-auto pr-1">
                  {vacancyApplicationCounts.map((row) => (
                    <div className="space-y-2" key={row.id}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="truncate text-sm font-medium text-slate-700">
                          {row.title}
                        </span>
                        <span className="shrink-0 text-sm font-semibold text-slate-900">
                          {row.count}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-500"
                          style={{
                            width: `${(row.count / maxVacancyCount) * 100}%`
                          }}
                        />
                      </div>
                      <span className="block text-xs text-slate-400">
                        {row.department}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default HRDashboard;
