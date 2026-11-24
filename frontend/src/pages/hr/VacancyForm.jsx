import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import {
  EMPLOYMENT_TYPES,
  JOB_STATUSES,
  getStatusLabel,
  toDateTimeLocal
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";

const emptyForm = {
  title: "",
  description: "",
  responsibilities: "",
  qualifications: "",
  location: "",
  employmentType: "FULL_TIME",
  salaryRange: "",
  deadline: "",
  departmentId: "",
  status: "DRAFT"
};

const primaryButtonClassName =
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const textLinkClassName =
  "inline-flex items-center rounded text-sm font-semibold text-indigo-600 transition hover:text-indigo-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

const inputBaseClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100";

const fieldClassName = `mt-1.5 ${inputBaseClassName}`;

const errorAlertClassName =
  "rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800";

function VacancyForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(emptyForm);
  const [departments, setDepartments] = useState([]);
  const [newDepartment, setNewDepartment] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [savingDepartment, setSavingDepartment] = useState(false);
  const [deadlineChanged, setDeadlineChanged] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const loadDepartments = useCallback(async () => {
    try {
      const response = await api.get("/departments");
      setDepartments(response.data.departments || []);
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to load departments.")
      );
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadDepartments();
    });
  }, [loadDepartments]);

  useEffect(() => {
    if (!isEdit) return;

    const loadVacancy = async () => {
      try {
        const response = await api.get("/admin/vacancies");
        const vacancy = (response.data.vacancies || []).find(
          (item) => item.id === id
        );

        if (!vacancy) {
          setError("Vacancy not found.");
          return;
        }

        setForm({
          title: vacancy.title || "",
          description: vacancy.description || "",
          responsibilities: vacancy.responsibilities || "",
          qualifications: vacancy.qualifications || "",
          location: vacancy.location || "",
          employmentType: vacancy.employmentType || "FULL_TIME",
          salaryRange: vacancy.salaryRange || "",
          deadline: toDateTimeLocal(vacancy.deadline),
          departmentId: vacancy.departmentId || vacancy.department?.id || "",
          status: vacancy.status || "DRAFT"
        });
        setDeadlineChanged(false);
        setError("");
      } catch (requestError) {
        setError(
          getErrorMessage(requestError, "Unable to load vacancy details.")
        );
      } finally {
        setLoading(false);
      }
    };

    queueMicrotask(() => {
      loadVacancy();
    });
  }, [id, isEdit]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));

    if (name === "deadline") {
      setDeadlineChanged(true);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setActionError("");

    if (
      !form.title.trim() ||
      !form.description.trim() ||
      !form.location.trim() ||
      !form.departmentId ||
      !form.employmentType
    ) {
      setActionError(
        "Title, description, location, department and employment type are required."
      );
      return;
    }

    if (!JOB_STATUSES.includes(form.status)) {
      setActionError("Invalid vacancy status.");
      return;
    }

    if (!EMPLOYMENT_TYPES.includes(form.employmentType)) {
      setActionError("Invalid employment type.");
      return;
    }

    const shouldSendDeadline = !isEdit || deadlineChanged;

    if (
      shouldSendDeadline &&
      form.deadline &&
      new Date(form.deadline).getTime() <= Date.now()
    ) {
      setActionError("Deadline must be in the future.");
      return;
    }

    if (isEdit) {
      const confirmed = window.confirm("Save changes to this vacancy?");

      if (!confirmed) return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      responsibilities: form.responsibilities.trim() || null,
      qualifications: form.qualifications.trim() || null,
      location: form.location.trim(),
      employmentType: form.employmentType,
      salaryRange: form.salaryRange.trim() || null,
      departmentId: form.departmentId,
      status: form.status
    };

    if (shouldSendDeadline) {
      payload.deadline = form.deadline
        ? new Date(form.deadline).toISOString()
        : null;
    }

    setSaving(true);

    try {
      if (isEdit) {
        await api.put(`/admin/vacancies/${id}`, payload);
      } else {
        await api.post("/admin/vacancies", payload);
      }

      navigate("/hr/vacancies", { replace: true });
    } catch (requestError) {
      setActionError(
        getErrorMessage(
          requestError,
          isEdit
            ? "Unable to update vacancy."
            : "Unable to create vacancy."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddDepartment = async (event) => {
    event.preventDefault();

    const name = newDepartment.trim();

    if (!name) return;

    setSavingDepartment(true);
    setActionError("");

    try {
      const response = await api.post("/departments", { name });
      const department = response.data.department;

      setDepartments((current) =>
        [...current.filter((item) => item.id !== department.id), department].sort(
          (first, second) => first.name.localeCompare(second.name)
        )
      );
      setForm((current) => ({ ...current, departmentId: department.id }));
      setNewDepartment("");
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to add department.")
      );
    } finally {
      setSavingDepartment(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link className={`${textLinkClassName} mb-2`} to="/hr/vacancies">
            Back to vacancies
          </Link>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            {isEdit ? "Edit vacancy" : "Create vacancy"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isEdit
              ? "Update the existing job opening."
              : "Add a new role to the recruitment pipeline."}
          </p>
        </div>
      </div>

      {loading && (
        <StateMessage
          variant="loading"
          title="Loading vacancy"
          message="Fetching the current vacancy details."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="Vacancy form unavailable"
          message={error}
          action={
            <Link className={secondaryButtonClassName} to="/hr/vacancies">
              Back to vacancies
            </Link>
          }
        />
      )}

      {!loading && !error && (
        <>
          {actionError && (
            <div className={errorAlertClassName} role="alert">
              {actionError}
            </div>
          )}

          <form
            className="space-y-6 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
            onSubmit={handleSubmit}
          >
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Title
                </span>
                <input
                  className={fieldClassName}
                  name="title"
                  value={form.title}
                  required
                  onChange={handleChange}
                  placeholder="Senior Software Engineer"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Location
                </span>
                <input
                  className={fieldClassName}
                  name="location"
                  value={form.location}
                  required
                  onChange={handleChange}
                  placeholder="Kathmandu / Remote"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Department
                </span>
                <select
                  className={fieldClassName}
                  name="departmentId"
                  value={form.departmentId}
                  required
                  onChange={handleChange}
                >
                  <option value="">Select a department</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Employment type
                </span>
                <select
                  className={fieldClassName}
                  name="employmentType"
                  value={form.employmentType}
                  onChange={handleChange}
                >
                  {EMPLOYMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {getStatusLabel(type)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Salary range
                </span>
                <input
                  className={fieldClassName}
                  name="salaryRange"
                  value={form.salaryRange}
                  onChange={handleChange}
                  placeholder="Negotiable"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Deadline
                </span>
                <input
                  className={fieldClassName}
                  type="datetime-local"
                  name="deadline"
                  value={form.deadline}
                  onChange={handleChange}
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Status
                </span>
                <select
                  className={fieldClassName}
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  {JOB_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {getStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block md:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Description
                </span>
                <textarea
                  className={`${fieldClassName} resize-y`}
                  name="description"
                  rows="4"
                  required
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Role summary and purpose..."
                />
              </label>

              <label className="block md:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Responsibilities
                </span>
                <textarea
                  className={`${fieldClassName} resize-y`}
                  name="responsibilities"
                  rows="3"
                  value={form.responsibilities}
                  onChange={handleChange}
                  placeholder="Key responsibilities..."
                />
              </label>

              <label className="block md:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Qualifications
                </span>
                <textarea
                  className={`${fieldClassName} resize-y`}
                  name="qualifications"
                  rows="3"
                  value={form.qualifications}
                  onChange={handleChange}
                  placeholder="Required skills and experience..."
                />
              </label>
            </div>

            {departments.length === 0 && (
              <div className="rounded-xl border border-slate-200">
                <StateMessage
                  title="No departments available"
                  message="Add a department below before creating a vacancy."
                />
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
              <button
                type="submit"
                className={primaryButtonClassName}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : isEdit
                    ? "Save changes"
                    : "Create vacancy"}
              </button>
              <Link className={secondaryButtonClassName} to="/hr/vacancies">
                Cancel
              </Link>
            </div>
          </form>

          <section className="flex flex-col gap-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Add a department
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                New departments can be used immediately in the form.
              </p>
            </div>
            <form
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={handleAddDepartment}
            >
              <input
                className={`${inputBaseClassName} sm:w-64`}
                value={newDepartment}
                onChange={(event) => setNewDepartment(event.target.value)}
                placeholder="Department name"
                aria-label="Department name"
              />
              <button
                type="submit"
                className={secondaryButtonClassName}
                disabled={savingDepartment || !newDepartment.trim()}
              >
                {savingDepartment ? "Adding..." : "Add department"}
              </button>
            </form>
          </section>
        </>
      )}
    </div>
  );
}

export default VacancyForm;
