import { useCallback, useEffect, useMemo, useState } from "react";

import api, { getErrorMessage } from "../../utils/api";
import StateMessage from "../../components/hr/StateMessage";

const sortDepartments = (items) =>
  [...items].sort((first, second) =>
    String(first.name || "").localeCompare(String(second.name || ""))
  );

const getJobCount = (department) => department?._count?.jobs || 0;

const jobLabel = (count) => (count === 1 ? "vacancy" : "vacancies");

const primaryButtonClassName =
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const smallButtonClassName =
  "inline-flex items-center justify-center rounded-md border px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const inputBaseClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100";

const cardClassName = "rounded-xl bg-white shadow-sm ring-1 ring-slate-200";

const sectionHeaderClassName = "border-b border-slate-200 px-5 py-4";

const sectionTitleClassName = "text-base font-semibold text-slate-900";

const sectionDescriptionClassName = "mt-1 text-sm text-slate-500";

const successAlertClassName =
  "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800";

const errorAlertClassName =
  "rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800";

const tableHeaderClassName =
  "px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500";

function HRDepartments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [editName, setEditName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const fetchDepartments = useCallback(async (cacheBust = false) => {
    const response = await api.get(
      "/departments",
      cacheBust ? { params: { _t: Date.now() } } : undefined
    );

    return sortDepartments(response.data.departments || []);
  }, []);

  const loadDepartments = useCallback(async () => {
    setLoading(true);

    try {
      setDepartments(await fetchDepartments());
      setError("");
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to load departments.")
      );
    } finally {
      setLoading(false);
    }
  }, [fetchDepartments]);

  useEffect(() => {
    queueMicrotask(() => {
      loadDepartments();
    });
  }, [loadDepartments]);

  const filteredDepartments = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) return departments;

    return departments.filter((department) =>
      String(department.name || "").toLowerCase().includes(search)
    );
  }, [departments, searchTerm]);

  const handleAddDepartment = async (event) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) return;

    setSaving(true);
    setNotice("");
    setActionError("");

    try {
      const response = await api.post("/departments", { name: trimmedName });
      const department = {
        ...response.data.department,
        _count: { jobs: 0 }
      };

      setDepartments((current) =>
        sortDepartments([
          ...current.filter((item) => item.id !== department.id),
          department
        ])
      );
      setName("");
      setNotice(`"${department.name}" was added.`);
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to add department.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (department) => {
    setEditingId(department.id);
    setEditName(department.name);
    setNotice("");
    setActionError("");
  };

  const handleCancelEdit = () => {
    setEditingId("");
    setEditName("");
  };

  const handleSaveEdit = async (id) => {
    const trimmedName = editName.trim();
    const currentDepartment = departments.find(
      (department) => department.id === id
    );

    if (!trimmedName) {
      setActionError("Department name is required.");
      return;
    }

    if (currentDepartment?.name === trimmedName) {
      handleCancelEdit();
      return;
    }

    setSavingEdit(true);
    setNotice("");
    setActionError("");

    try {
      const response = await api.put(`/departments/${id}`, {
        name: trimmedName
      });
      const department = response.data.department;

      setDepartments((current) =>
        sortDepartments(
          current.map((item) => (item.id === id ? department : item))
        )
      );
      handleCancelEdit();
      setNotice(`Department renamed to "${department.name}".`);
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to update department.")
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (department) => {
    const departmentId = department?.id;

    if (!departmentId) {
      setActionError("Unable to delete department: missing department ID.");
      return;
    }

    const count = getJobCount(department);

    if (count > 0) {
      setActionError(
        `Cannot delete "${department.name}" because it has ${count} ${jobLabel(count)}.`
      );
      return;
    }

    const confirmed = window.confirm(
      `Delete "${department.name}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(departmentId);
    setNotice("");
    setActionError("");

    try {
      const response = await api.delete(
        `/departments/${encodeURIComponent(departmentId)}`
      );

      if (response.data?.success === false) {
        throw new Error(
          response.data.message || "Unable to delete department."
        );
      }

      if (
        response.data?.deletedId &&
        response.data.deletedId !== departmentId
      ) {
        throw new Error("Delete confirmation did not match this department.");
      }

      setDepartments((current) =>
        sortDepartments(current.filter((item) => item.id !== departmentId))
      );
      setNotice(`"${department.name}" was deleted.`);
      setError("");

      try {
        setDepartments(await fetchDepartments(true));
      } catch (refreshError) {
        setActionError(
          `"${department.name}" was deleted, but the latest list could not be refreshed: ${getErrorMessage(refreshError, "Unable to refresh departments.")}`
        );
      }
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to delete department.")
      );
    } finally {
      setDeletingId("");
    }
  };

  const renderNameCell = (department) => {
    if (editingId === department.id) {
      return (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            className={`${inputBaseClassName} sm:max-w-xs`}
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
            aria-label={`Rename ${department.name}`}
            autoFocus
          />
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              className={`${smallButtonClassName} border-indigo-200 bg-indigo-600 text-white hover:bg-indigo-700`}
              onClick={() => handleSaveEdit(department.id)}
              disabled={savingEdit || !editName.trim()}
            >
              {savingEdit ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              className={`${smallButtonClassName} border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
              onClick={handleCancelEdit}
              disabled={savingEdit}
            >
              Cancel
            </button>
          </div>
        </div>
      );
    }

    return (
      <strong className="font-semibold text-slate-900">{department.name}</strong>
    );
  };

  const renderActions = (department) => {
    const count = getJobCount(department);

    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={`${smallButtonClassName} border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100`}
          onClick={() => handleStartEdit(department)}
          disabled={editingId === department.id || Boolean(deletingId)}
        >
          Edit
        </button>
        <button
          type="button"
          className={`${smallButtonClassName} border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100`}
          onClick={() => handleDelete(department)}
          disabled={count > 0 || editingId === department.id || Boolean(deletingId)}
          title={
            count > 0
              ? `Delete unavailable: ${count} ${jobLabel(count)} still reference this department`
              : "Delete department"
          }
        >
          {deletingId === department.id ? "Deleting..." : "Delete"}
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Departments
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage the departments used by job vacancies.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
            {departments.length} total
          </span>
          <button
            type="button"
            className={secondaryButtonClassName}
            onClick={loadDepartments}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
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

      {loading && (
        <StateMessage
          variant="loading"
          title="Loading departments"
          message="Fetching the department list and job counts."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="Departments unavailable"
          message={error}
          action={
            <button
              type="button"
              className={secondaryButtonClassName}
              onClick={loadDepartments}
            >
              Try again
            </button>
          }
        />
      )}

      {!loading && !error && (
        <>
          <section className={`${cardClassName} p-5`}>
            <h3 className={sectionTitleClassName}>Add a department</h3>
            <p className={sectionDescriptionClassName}>
              New departments can be used immediately when creating vacancies.
            </p>
            <form
              className="mt-4 flex flex-col gap-3 sm:flex-row"
              onSubmit={handleAddDepartment}
            >
              <input
                className={inputBaseClassName}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Department name"
                aria-label="Department name"
                required
              />
              <button
                type="submit"
                className={primaryButtonClassName}
                disabled={saving || !name.trim()}
              >
                {saving ? "Adding..." : "Add department"}
              </button>
            </form>
          </section>

          {departments.length === 0 ? (
            <StateMessage
              title="No departments yet"
              message="Add a department above to start organizing vacancies."
            />
          ) : (
            <section className={cardClassName}>
              <div className={sectionHeaderClassName}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className={sectionTitleClassName}>Department list</h3>
                    <p className={sectionDescriptionClassName}>
                      Vacancy counts are reported by the backend.
                    </p>
                  </div>
                  <div className="w-full sm:w-72">
                    <input
                      className={inputBaseClassName}
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="Search departments"
                      aria-label="Search departments"
                    />
                  </div>
                </div>
                <p className="mt-3 text-xs font-medium text-slate-500">
                  Showing {filteredDepartments.length} of {departments.length}
                </p>
              </div>

              {filteredDepartments.length === 0 ? (
                <StateMessage
                  title="No matching departments"
                  message={`No department matches "${searchTerm}".`}
                />
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full divide-y divide-slate-200 text-left text-sm">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className={tableHeaderClassName}>Department</th>
                          <th className={`${tableHeaderClassName} text-center`}>
                            Vacancies
                          </th>
                          <th className={`${tableHeaderClassName} text-right`}>
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredDepartments.map((department) => (
                          <tr
                            className="transition-colors hover:bg-slate-50/70"
                            key={department.id}
                          >
                            <td className="px-5 py-4 align-middle">
                              {renderNameCell(department)}
                            </td>
                            <td className="px-5 py-4 text-center align-middle">
                              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
                                {getJobCount(department)}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right align-middle">
                              {renderActions(department)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y divide-slate-100 md:hidden">
                    {filteredDepartments.map((department) => (
                      <div className="space-y-3 p-5" key={department.id}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            {renderNameCell(department)}
                            <p className="mt-1 text-xs text-slate-500">
                              {getJobCount(department)}{" "}
                              {jobLabel(getJobCount(department))}
                            </p>
                          </div>
                          <span className="inline-flex shrink-0 items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
                            {getJobCount(department)}
                          </span>
                        </div>
                        {renderActions(department)}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default HRDepartments;
