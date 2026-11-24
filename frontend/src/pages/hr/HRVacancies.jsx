import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import {
  JOB_STATUSES,
  formatDate,
  getStatusLabel
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";

const primaryButtonClassName =
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

const textLinkClassName =
  "inline-flex items-center rounded text-sm font-semibold text-indigo-600 transition hover:text-indigo-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const quietLinkClassName =
  "inline-flex items-center rounded text-sm font-semibold text-slate-500 transition hover:text-slate-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const fieldClassName =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const cardClassName = "rounded-xl bg-white shadow-sm ring-1 ring-slate-200";

const successAlertClassName =
  "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800";

const errorAlertClassName =
  "rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800";

const tableHeaderClassName =
  "px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500";

const tableCellClassName = "px-5 py-4 align-middle";

function HRVacancies() {
  const [vacancies, setVacancies] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const loadVacancies = useCallback(async ({ silent = false } = {}) => {
    try {
      const response = await api.get("/admin/vacancies");
      setVacancies(response.data.vacancies || []);
      setError("");
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to load vacancies.")
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadVacancies();
    });
  }, [loadVacancies]);

  const visibleVacancies = useMemo(() => {
    const term = search.trim().toLowerCase();

    return vacancies.filter((vacancy) => {
      const matchesStatus =
        !statusFilter || vacancy.status === statusFilter;
      const matchesTerm =
        !term ||
        [vacancy.title, vacancy.department?.name, vacancy.location]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));

      return matchesStatus && matchesTerm;
    });
  }, [vacancies, search, statusFilter]);

  const handleStatusChange = async (vacancy, nextStatus) => {
    const confirmed = window.confirm(
      nextStatus === "PUBLISHED"
        ? `Publish "${vacancy.title}"?`
        : nextStatus === "CLOSED"
          ? `Close "${vacancy.title}"?`
          : `Move "${vacancy.title}" back to draft?`
    );

    if (!confirmed) return;

    setUpdatingId(vacancy.id);
    setActionError("");
    setNotice("");

    try {
      await api.patch(`/admin/vacancies/${vacancy.id}/status`, {
        status: nextStatus
      });

      await loadVacancies({ silent: true });
      setNotice(`Vacancy ${getStatusLabel(nextStatus).toLowerCase()}.`);
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to update vacancy status.")
      );
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Manage vacancies
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create roles, edit details and control publishing.
          </p>
        </div>
        <Link className={primaryButtonClassName} to="/hr/vacancies/new">
          New vacancy
        </Link>
      </div>

      {notice && (
        <div className={successAlertClassName} role="status">
          {notice}
        </div>
      )}
      {actionError && (
        <div className={errorAlertClassName} role="alert">
          {actionError}
        </div>
      )}

      <section className={`${cardClassName} p-5`}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              Search vacancies
            </span>
            <input
              type="search"
              value={search}
              placeholder="Title, department or location"
              onChange={(event) => setSearch(event.target.value)}
              className={fieldClassName}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={fieldClassName}
            >
              <option value="">All statuses</option>
              {JOB_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {getStatusLabel(status)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {loading && (
        <StateMessage
          variant="loading"
          title="Loading vacancies"
          message="Fetching the latest job openings."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="Vacancies unavailable"
          message={error}
          action={
            <button
              type="button"
              className={secondaryButtonClassName}
              onClick={() => {
                setLoading(true);
                loadVacancies();
              }}
            >
              Try again
            </button>
          }
        />
      )}

      {!loading && !error && vacancies.length === 0 && (
        <StateMessage
          title="No vacancies yet"
          message="Create your first vacancy to start receiving applications."
          action={
            <Link className={primaryButtonClassName} to="/hr/vacancies/new">
              Create vacancy
            </Link>
          }
        />
      )}

      {!loading && !error && vacancies.length > 0 && (
        <section className={cardClassName}>
          {visibleVacancies.length === 0 ? (
            <StateMessage
              title="No matching vacancies"
              message="Try a different search term or status."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[64rem] divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className={tableHeaderClassName}>Title</th>
                    <th className={tableHeaderClassName}>Department</th>
                    <th className={tableHeaderClassName}>Location</th>
                    <th className={tableHeaderClassName}>Status</th>
                    <th className={tableHeaderClassName}>Applications</th>
                    <th className={tableHeaderClassName}>Created</th>
                    <th className={tableHeaderClassName} aria-label="Actions" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleVacancies.map((vacancy) => (
                    <tr
                      className="transition-colors hover:bg-slate-50/70"
                      key={vacancy.id}
                    >
                      <td className={tableCellClassName}>
                        <strong className="block font-semibold text-slate-900">
                          {vacancy.title}
                        </strong>
                        <span className="mt-1 block text-xs text-slate-500">
                          {getStatusLabel(vacancy.employmentType)}
                        </span>
                      </td>
                      <td className={`${tableCellClassName} text-slate-700`}>
                        {vacancy.department?.name || "N/A"}
                      </td>
                      <td className={`${tableCellClassName} text-slate-700`}>
                        {vacancy.location || "N/A"}
                      </td>
                      <td className={tableCellClassName}>
                        <StatusBadge status={vacancy.status} />
                      </td>
                      <td className={`${tableCellClassName} text-slate-600`}>
                        {vacancy._count?.applications || 0}
                      </td>
                      <td className={`${tableCellClassName} text-slate-600`}>
                        {formatDate(vacancy.createdAt)}
                      </td>
                      <td className={tableCellClassName}>
                        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                          <Link
                            className={textLinkClassName}
                            to={`/hr/vacancies/${vacancy.id}/edit`}
                          >
                            Edit
                          </Link>
                          {vacancy.status !== "PUBLISHED" && (
                            <button
                              type="button"
                              className={textLinkClassName}
                              disabled={updatingId === vacancy.id}
                              onClick={() =>
                                handleStatusChange(vacancy, "PUBLISHED")
                              }
                            >
                              Publish
                            </button>
                          )}
                          {vacancy.status === "PUBLISHED" && (
                            <button
                              type="button"
                              className={textLinkClassName}
                              disabled={updatingId === vacancy.id}
                              onClick={() =>
                                handleStatusChange(vacancy, "CLOSED")
                              }
                            >
                              Close
                            </button>
                          )}
                          {vacancy.status === "CLOSED" && (
                            <button
                              type="button"
                              className={quietLinkClassName}
                              disabled={updatingId === vacancy.id}
                              onClick={() =>
                                handleStatusChange(vacancy, "DRAFT")
                              }
                            >
                              Draft
                            </button>
                          )}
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

export default HRVacancies;
