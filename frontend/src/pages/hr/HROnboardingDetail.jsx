import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import {
  ONBOARDING_STATUSES,
  TASK_STATUSES,
  formatDate,
  formatDateTime,
  getStatusLabel
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";

const cardClassName = "rounded-xl bg-white shadow-sm ring-1 ring-slate-200";

const primaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const smallButtonClassName =
  "inline-flex items-center justify-center rounded-md border px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const toInputDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

function HROnboardingDetail() {
  const { id } = useParams();
  const [onboarding, setOnboarding] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionId, setActionId] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [status, setStatus] = useState("INITIATED");
  const [remarks, setRemarks] = useState({});
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    dueDate: ""
  });

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get(`/admin/onboarding/${id}`);
      const record = response.data.onboarding;

      setOnboarding(record);
      setJoiningDate(toInputDate(record?.employee?.joiningDate));
      setStatus(record?.status || "INITIATED");
      setError("");
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to load onboarding details."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    queueMicrotask(() => {
      loadData();
    });
  }, [loadData]);

  const clearMessages = () => {
    setNotice("");
    setEmailNotice("");
    setActionError("");
  };

  const showResponse = (response, fallback) => {
    const message = response.data.message || fallback;

    setNotice(
      response.data.emailSent === false
        ? `${message} Email notification was not sent.`
        : message
    );
    setEmailNotice(
      response.data.emailSent === false
        ? response.data.emailError || "The email notification was not sent."
        : ""
    );
  };

  const handleJoiningDate = async (event) => {
    event.preventDefault();
    clearMessages();

    if (!joiningDate) {
      setActionError("Select a joining date.");
      return;
    }

    setActionId("joining-date");

    try {
      const response = await api.patch(`/admin/onboarding/${id}/joining-date`, {
        joiningDate
      });
      setNotice(response.data.message || "Joining date updated successfully.");
      setOnboarding(response.data.onboarding);
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to update the joining date.")
      );
    } finally {
      setActionId("");
    }
  };

  const handleStatus = async () => {
    clearMessages();
    setActionId("status");

    try {
      const response = await api.patch(`/admin/onboarding/${id}/status`, {
        status
      });
      showResponse(response, "Onboarding status updated successfully.");
      setOnboarding(response.data.onboarding);
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to update onboarding status.")
      );
    } finally {
      setActionId("");
    }
  };

  const handleDocumentReview = async (document, nextStatus) => {
    clearMessages();

    if (nextStatus === "REJECTED" && !remarks[document.id]?.trim()) {
      setActionError("Enter a reason before rejecting a document.");
      return;
    }

    setActionId(document.id);

    try {
      const response = await api.patch(
        `/admin/onboarding/documents/${document.id}/verify`,
        {
          status: nextStatus,
          remarks: remarks[document.id]?.trim() || null
        }
      );
      showResponse(response, "Document updated successfully.");
      setOnboarding(response.data.onboarding);
      setRemarks((current) => ({ ...current, [document.id]: "" }));
    } catch (requestError) {
      setActionError(getErrorMessage(requestError, "Unable to review document."));
    } finally {
      setActionId("");
    }
  };

  const handleViewDocument = async (document) => {
    clearMessages();

    try {
      const response = await api.get(
        `/admin/onboarding/documents/${document.id}/url`
      );
      window.open(response.data.url, "_blank", "noopener,noreferrer");
    } catch (requestError) {
      setActionError(getErrorMessage(requestError, "Unable to open document."));
    }
  };

  const handleAddTask = async (event) => {
    event.preventDefault();
    clearMessages();

    if (!taskForm.title.trim()) {
      setActionError("Task title is required.");
      return;
    }

    setActionId("add-task");

    try {
      const response = await api.post(`/admin/onboarding/${id}/tasks`, {
        title: taskForm.title.trim(),
        description: taskForm.description.trim() || null,
        dueDate: taskForm.dueDate || null
      });
      setNotice(response.data.message || "Onboarding task added successfully.");
      setOnboarding(response.data.onboarding);
      setTaskForm({ title: "", description: "", dueDate: "" });
    } catch (requestError) {
      setActionError(getErrorMessage(requestError, "Unable to add task."));
    } finally {
      setActionId("");
    }
  };

  const handleTaskStatus = async (task, nextStatus) => {
    clearMessages();
    setActionId(task.id);

    try {
      const response = await api.patch(
        `/admin/onboarding/tasks/${task.id}`,
        { status: nextStatus }
      );
      setNotice(response.data.message || "Onboarding task updated successfully.");
      setOnboarding(response.data.onboarding);
    } catch (requestError) {
      setActionError(getErrorMessage(requestError, "Unable to update task."));
    } finally {
      setActionId("");
    }
  };

  const handleComplete = async () => {
    if (
      !window.confirm("Mark this onboarding as completed and activate the employee?")
    ) {
      return;
    }

    clearMessages();
    setActionId("complete");

    try {
      const response = await api.post(`/admin/onboarding/${id}/complete`);
      showResponse(response, "Onboarding completed successfully.");
      setOnboarding(response.data.onboarding);
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to complete onboarding.")
      );
    } finally {
      setActionId("");
    }
  };

  if (loading) {
    return (
      <StateMessage
        variant="loading"
        title="Loading onboarding details"
        message="Fetching employee information, documents and tasks."
      />
    );
  }

  if (error || !onboarding) {
    return (
      <StateMessage
        variant="error"
        title="Onboarding details unavailable"
        message={error || "Onboarding record was not found."}
        action={
          <div className="flex gap-3">
            <button
              type="button"
              className={secondaryButtonClassName}
              onClick={loadData}
            >
              Try again
            </button>
            <Link className={secondaryButtonClassName} to="/hr/onboarding">
              Back to onboarding
            </Link>
          </div>
        }
      />
    );
  }

  const canComplete =
    onboarding.status !== "COMPLETED" &&
    onboarding.progress?.documents?.total > 0 &&
    onboarding.progress.documents.verified ===
      onboarding.progress.documents.total &&
    onboarding.progress?.tasks?.total > 0 &&
    onboarding.progress.tasks.completed === onboarding.progress.tasks.total;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
            to="/hr/onboarding"
          >
            ← Back to onboarding
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              {onboarding.employee?.candidate?.name || "Employee"}
            </h2>
            <StatusBadge status={onboarding.status} />
            <StatusBadge status={onboarding.employee?.employmentStatus} />
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {onboarding.employee?.employeeCode} ·{" "}
            {onboarding.employee?.jobTitle || "Position not specified"}
          </p>
        </div>
        <button
          type="button"
          className={primaryButtonClassName}
          onClick={handleComplete}
          disabled={!canComplete || actionId === "complete"}
        >
          {actionId === "complete" ? "Working..." : "Complete Onboarding"}
        </button>
      </div>

      {notice && (
        <div
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          role="status"
        >
          {notice}
        </div>
      )}
      {emailNotice && (
        <div
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
          role="status"
        >
          {emailNotice}
        </div>
      )}
      {actionError && (
        <div
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          role="alert"
        >
          {actionError}
        </div>
      )}

      <section className={`${cardClassName} p-5 sm:p-6`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <p>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Candidate email
            </span>
            <span className="text-sm text-slate-800">
              {onboarding.employee?.candidate?.email || "N/A"}
            </span>
          </p>
          <p>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Department
            </span>
            <span className="text-sm text-slate-800">
              {onboarding.employee?.department?.name || "N/A"}
            </span>
          </p>
          <p>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Started
            </span>
            <span className="text-sm text-slate-800">
              {formatDateTime(onboarding.startedAt)}
            </span>
          </p>
          <p>
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Completed
            </span>
            <span className="text-sm text-slate-800">
              {formatDateTime(onboarding.completedAt)}
            </span>
          </p>
        </div>

        <div className="mt-5 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2">
          <form className="space-y-2" onSubmit={handleJoiningDate}>
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="joining-date"
            >
              Joining date
            </label>
            <div className="flex gap-2">
              <input
                id="joining-date"
                className={inputClassName}
                type="date"
                value={joiningDate}
                onChange={(event) => setJoiningDate(event.target.value)}
              />
              <button
                type="submit"
                className={secondaryButtonClassName}
                disabled={actionId === "joining-date"}
              >
                Save
              </button>
            </div>
          </form>

          <div className="space-y-2">
            <label
              className="block text-sm font-medium text-slate-700"
              htmlFor="onboarding-status"
            >
              Onboarding status
            </label>
            <div className="flex gap-2">
              <select
                id="onboarding-status"
                className={inputClassName}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                {ONBOARDING_STATUSES.filter((item) => item !== "COMPLETED").map(
                  (item) => (
                    <option key={item} value={item}>
                      {getStatusLabel(item)}
                    </option>
                  )
                )}
              </select>
              <button
                type="button"
                className={secondaryButtonClassName}
                onClick={handleStatus}
                disabled={actionId === "status"}
              >
                Update
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 border-t border-slate-200 pt-5">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span className="font-semibold">Overall progress</span>
            <span>{onboarding.progress?.percent || 0}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600"
              style={{ width: `${onboarding.progress?.percent || 0}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {onboarding.progress?.documents?.verified || 0} of{" "}
            {onboarding.progress?.documents?.total || 0} documents verified ·{" "}
            {onboarding.progress?.tasks?.completed || 0} of{" "}
            {onboarding.progress?.tasks?.total || 0} tasks completed
          </p>
        </div>
      </section>

      <section className={`${cardClassName} p-5 sm:p-6`}>
        <h3 className="text-lg font-semibold text-slate-900">Documents</h3>
        <p className="mt-1 text-sm text-slate-500">
          Verify submitted documents or request a correction.
        </p>

        <div className="mt-4 space-y-3">
          {(onboarding.documents || []).map((document) => (
            <div
              className="rounded-lg border border-slate-200 p-4"
              key={document.id}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">{document.name}</p>
                    <StatusBadge status={document.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {document.fileName || "No file submitted"}
                    {document.submittedAt
                      ? ` · Submitted ${formatDateTime(document.submittedAt)}`
                      : ""}
                  </p>
                  {document.remarks && (
                    <p className="mt-2 text-sm text-rose-700">
                      Note: {document.remarks}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={`${smallButtonClassName} border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100`}
                    onClick={() => handleViewDocument(document)}
                    disabled={!document.hasDocument}
                  >
                    {document.hasDocument ? "View" : "No document uploaded"}
                  </button>
                  <button
                    type="button"
                    className={`${smallButtonClassName} border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}
                    onClick={() => handleDocumentReview(document, "VERIFIED")}
                    disabled={actionId === document.id || !document.hasDocument}
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    className={`${smallButtonClassName} border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100`}
                    onClick={() => handleDocumentReview(document, "REJECTED")}
                    disabled={actionId === document.id || !document.hasDocument}
                  >
                    Reject
                  </button>
                </div>
              </div>
              <input
                className={`${inputClassName} mt-3`}
                value={remarks[document.id] || ""}
                onChange={(event) =>
                  setRemarks((current) => ({
                    ...current,
                    [document.id]: event.target.value
                  }))
                }
                placeholder="Review note (required to reject)"
                aria-label={`Review note for ${document.name}`}
              />
            </div>
          ))}
        </div>
      </section>

      <section className={`${cardClassName} p-5 sm:p-6`}>
        <h3 className="text-lg font-semibold text-slate-900">Tasks</h3>
        <p className="mt-1 text-sm text-slate-500">
          Add onboarding tasks and update their progress.
        </p>

        <div className="mt-4 space-y-3">
          {(onboarding.tasks || []).map((task) => (
            <div
              className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
              key={task.id}
            >
              <div>
                <p className="font-semibold text-slate-900">{task.title}</p>
                {task.description && (
                  <p className="mt-1 text-sm text-slate-600">{task.description}</p>
                )}
                <p className="mt-1 text-xs text-slate-500">
                  Due {formatDate(task.dueDate)}
                  {task.completedAt
                    ? ` · Completed ${formatDateTime(task.completedAt)}`
                    : ""}
                </p>
              </div>
              <select
                className={`${inputClassName} sm:w-48`}
                value={task.status}
                onChange={(event) => handleTaskStatus(task, event.target.value)}
                aria-label={`Status for ${task.title}`}
                disabled={actionId === task.id}
              >
                {TASK_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {getStatusLabel(item)}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <form
          className="mt-5 grid gap-3 border-t border-slate-200 pt-5 sm:grid-cols-2"
          onSubmit={handleAddTask}
        >
          <label className="text-sm font-medium text-slate-700">
            Task title
            <input
              className={`mt-1.5 ${inputClassName}`}
              value={taskForm.title}
              onChange={(event) =>
                setTaskForm((current) => ({
                  ...current,
                  title: event.target.value
                }))
              }
              placeholder="New onboarding task"
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Due date
            <input
              className={`mt-1.5 ${inputClassName}`}
              type="date"
              value={taskForm.dueDate}
              onChange={(event) =>
                setTaskForm((current) => ({
                  ...current,
                  dueDate: event.target.value
                }))
              }
            />
          </label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            Description
            <input
              className={`mt-1.5 ${inputClassName}`}
              value={taskForm.description}
              onChange={(event) =>
                setTaskForm((current) => ({
                  ...current,
                  description: event.target.value
                }))
              }
              placeholder="Optional task details"
            />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className={secondaryButtonClassName}
              disabled={actionId === "add-task"}
            >
              Add Task
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default HROnboardingDetail;
