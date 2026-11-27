import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import {
  APPLICATION_STATUSES,
  formatAmount,
  formatDate,
  getStatusLabel
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";
import ResumeLink from "../../components/hr/ResumeLink";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

const textLinkClassName =
  "inline-flex items-center rounded text-sm font-semibold text-indigo-600 transition hover:text-indigo-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

const fieldClassName =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

function HRApplications() {
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [vacancyFilter, setVacancyFilter] = useState("");
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadApplications = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get("/admin/applications");

      setApplications(response.data.applications || []);
      setError("");
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to load applications.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadApplications();
    });
  }, [loadApplications]);

  const vacancyOptions = useMemo(() => {
    const options = new Map();

    applications.forEach((application) => {
      const vacancy = application.jobVacancy;

      if (vacancy?.id) {
        options.set(vacancy.id, {
          id: vacancy.id,
          title: vacancy.title || "Untitled vacancy"
        });
      }
    });

    return [...options.values()].sort((first, second) =>
      first.title.localeCompare(second.title)
    );
  }, [applications]);

  const visibleApplications = useMemo(() => {
    const term = search.trim().toLowerCase();

    return applications.filter((application) => {
      const matchesSearch =
        !term ||
        [application.candidate?.name, application.candidate?.email]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));

      const matchesStatus =
        !statusFilter || application.status === statusFilter;

      const matchesVacancy =
        !vacancyFilter || application.jobVacancy?.id === vacancyFilter;

      return matchesSearch && matchesStatus && matchesVacancy;
    });
  }, [applications, search, statusFilter, vacancyFilter]);

  const activeFilters = Boolean(search.trim() || statusFilter || vacancyFilter);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setVacancyFilter("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Manage applications
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Review candidates, resumes and hiring progress.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
          {visibleApplications.length} of {applications.length} shown
        </span>
      </div>

      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              Search candidates
            </span>
            <input
              type="search"
              value={search}
              placeholder="Name or email"
              onChange={(event) => setSearch(event.target.value)}
              className={fieldClassName}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Vacancy</span>
            <select
              value={vacancyFilter}
              onChange={(event) => setVacancyFilter(event.target.value)}
              className={fieldClassName}
            >
              <option value="">All vacancies</option>
              {vacancyOptions.map((vacancy) => (
                <option key={vacancy.id} value={vacancy.id}>
                  {vacancy.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={fieldClassName}
            >
              <option value="">All statuses</option>
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {getStatusLabel(status)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {activeFilters && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      {loading && (
        <StateMessage
          variant="loading"
          title="Loading applications"
          message="Fetching candidate submissions."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="Applications unavailable"
          message={error}
          action={
            <button
              type="button"
              className={secondaryButtonClassName}
              onClick={() => {
                setLoading(true);
                loadApplications();
              }}
            >
              Try again
            </button>
          }
        />
      )}

      {!loading && !error && applications.length === 0 && (
        <StateMessage
          title="No applications found"
          message={
            statusFilter
              ? `There are no applications with status ${getStatusLabel(
                  statusFilter
                )}.`
              : "Candidate applications will appear here once submitted."
          }
        />
      )}

      {!loading && !error && applications.length > 0 && (
        <section className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          {visibleApplications.length === 0 ? (
            <StateMessage
              title="No matching candidates"
              message="Try a different name, email, vacancy or status."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[88rem] divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    {[
                      "Candidate name",
                      "Email",
                      "Phone",
                      "Job title",
                      "Department",
                      "Applied date",
                      "Expected salary",
                      "Experience level",
                      "Status",
                      "Actions"
                    ].map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleApplications.map((application) => (
                    <tr
                      className="transition-colors hover:bg-slate-50/70"
                      key={application.id}
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                        {application.candidate?.name || "N/A"}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {application.candidate?.email || "N/A"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {application.candidate?.phone || "N/A"}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {application.jobVacancy?.title || "N/A"}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {application.jobVacancy?.department?.name || "N/A"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {formatDate(application.submittedAt)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {formatAmount(application.expectedSalary)}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {application.experienceLevel || "N/A"}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={application.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-2">
                          <Link
                            className={textLinkClassName}
                            to={`/hr/applications/${application.id}`}
                          >
                            View details
                          </Link>
                          <ResumeLink
                            url={application.resumeUrl}
                            label="Resume"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default HRApplications;
