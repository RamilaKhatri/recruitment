import { useCallback, useEffect, useMemo, useState } from "react";

import api, { getErrorMessage } from "../../utils/api";
import {
  formatDate,
  formatTime,
  getStatusLabel,
  INTERVIEW_RESULTS,
  INTERVIEW_TYPES
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";

const activeStatuses = ["SCHEDULED", "RESCHEDULED"];
const eligibleApplicationStatuses = ["SHORTLISTED", "INTERVIEW"];

const emptyForm = {
  applicationId: "",
  title: "",
  round: "",
  date: "",
  startTime: "",
  endTime: "",
  type: "ONLINE",
  meetingUrl: "",
  location: "",
  interviewerId: "",
  interviewerName: "",
  instructions: "",
  internalNotes: ""
};

const emptyFeedbackForm = {
  result: "PASSED",
  feedback: ""
};

const primaryButtonClassName =
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const smallButtonClassName =
  "inline-flex items-center justify-center rounded-md border px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const inputBaseClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100";

const fieldClassName = `mt-1.5 ${inputBaseClassName}`;

const cardClassName = "rounded-xl bg-white shadow-sm ring-1 ring-slate-200";

const tableHeaderClassName =
  "px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500";

const splitLocalDateTime = (value) => {
  if (!value) return { date: "", time: "" };

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return { date: "", time: "" };

  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return {
    date: local.toISOString().slice(0, 10),
    time: local.toISOString().slice(11, 16)
  };
};

const formatInterviewWindow = (interview) =>
  `${formatDate(interview.startsAt)} · ${formatTime(interview.startsAt)} – ${formatTime(interview.endsAt)}`;

const getInterviewerName = (interview) =>
  interview.interviewer?.name ||
  interview.interviewerName ||
  "Not assigned";

const isActiveInterview = (interview) =>
  activeStatuses.includes(interview.status);

function HRInterviews() {
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviewers, setInterviewers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [filter, setFilter] = useState("upcoming");
  const [searchTerm, setSearchTerm] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingInterview, setEditingInterview] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [cancelingId, setCancelingId] = useState("");
  const [feedbackInterview, setFeedbackInterview] = useState(null);
  const [feedbackForm, setFeedbackForm] = useState(emptyFeedbackForm);
  const [savingFeedback, setSavingFeedback] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [interviewsResponse, applicationsResponse, interviewersResponse] =
        await Promise.all([
          api.get("/admin/interviews"),
          api.get("/admin/applications"),
          api.get("/admin/interviewers")
        ]);

      setInterviews(interviewsResponse.data.interviews || []);
      setApplications(
        (applicationsResponse.data.applications || []).filter((application) =>
          eligibleApplicationStatuses.includes(application.status)
        )
      );
      setInterviewers(interviewersResponse.data.interviewers || []);
      setError("");
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to load interview data.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadData();
    });
  }, [loadData]);

  const filteredInterviews = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    const now = new Date();

    const filtered = interviews.filter((interview) => {
      if (filter === "upcoming") {
        if (
          !isActiveInterview(interview) ||
          new Date(interview.startsAt) < now
        ) {
          return false;
        }
      } else if (filter === "completed") {
        if (interview.status !== "COMPLETED") return false;
      } else if (filter === "cancelled") {
        if (interview.status !== "CANCELLED") return false;
      }

      if (!search) return true;

      return [
        interview.title,
        interview.application?.candidate?.name,
        interview.application?.jobVacancy?.title,
        interview.round
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(search));
    });

    return filtered.sort((first, second) => {
      const firstTime = new Date(first.startsAt).getTime();
      const secondTime = new Date(second.startsAt).getTime();

      return filter === "upcoming"
        ? firstTime - secondTime
        : secondTime - firstTime;
    });
  }, [filter, interviews, searchTerm]);

  const filterCounts = useMemo(
    () => ({
      upcoming: interviews.filter(
        (interview) =>
          isActiveInterview(interview) &&
          new Date(interview.startsAt) >= new Date()
      ).length,
      completed: interviews.filter(
        (interview) => interview.status === "COMPLETED"
      ).length,
      cancelled: interviews.filter(
        (interview) => interview.status === "CANCELLED"
      ).length,
      all: interviews.length
    }),
    [interviews]
  );

  const clearMessages = () => {
    setNotice("");
    setEmailNotice("");
    setActionError("");
  };

  const openScheduleForm = () => {
    clearMessages();
    setEditingInterview(null);
    setForm({
      ...emptyForm,
      round: "First Round",
      type: "ONLINE"
    });
    setFormOpen(true);
  };

  const openEditForm = (interview) => {
    clearMessages();
    const start = splitLocalDateTime(interview.startsAt);
    const end = splitLocalDateTime(interview.endsAt);

    setEditingInterview(interview);
    setForm({
      applicationId: interview.applicationId,
      title: interview.title || "",
      round: interview.round || "",
      date: start.date,
      startTime: start.time,
      endTime: end.time,
      type: interview.type || "ONLINE",
      meetingUrl: interview.meetingUrl || "",
      location: interview.location || "",
      interviewerId: interview.interviewerId || "",
      interviewerName:
        interview.interviewerName || interview.interviewer?.name || "",
      instructions: interview.instructions || "",
      internalNotes: interview.internalNotes || ""
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingInterview(null);
    setForm(emptyForm);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    clearMessages();

    const applicationId = editingInterview
      ? editingInterview.applicationId
      : form.applicationId;

    if (
      !applicationId ||
      !form.title.trim() ||
      !form.round.trim() ||
      !form.date ||
      !form.startTime ||
      !form.endTime
    ) {
      setActionError(
        "Application, title, round, date, start time and end time are required."
      );
      return;
    }

    const payload = {
      applicationId,
      title: form.title.trim(),
      round: form.round.trim(),
      type: form.type,
      startsAt: new Date(`${form.date}T${form.startTime}:00`).toISOString(),
      endsAt: new Date(`${form.date}T${form.endTime}:00`).toISOString(),
      meetingUrl: form.type === "ONLINE" ? form.meetingUrl.trim() : null,
      location: form.type === "IN_PERSON" ? form.location.trim() : null,
      interviewerId: form.interviewerId || null,
      interviewerName: form.interviewerId
        ? null
        : form.interviewerName.trim() || null,
      instructions: form.instructions.trim() || null,
      internalNotes: form.internalNotes.trim() || null
    };

    setSaving(true);

    try {
      const response = await (editingInterview
        ? api.put(`/admin/interviews/${editingInterview.id}`, payload)
        : api.post("/admin/interviews", payload));

      setNotice(response.data.message || "Interview saved.");
      setEmailNotice(
        response.data.emailSent
          ? ""
          : response.data.emailError || "The email notification was not sent."
      );
      closeForm();
      await loadData();
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to save interview.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancelInterview = async (interview) => {
    if (!window.confirm(`Cancel the interview "${interview.title}"?`)) return;

    clearMessages();
    setCancelingId(interview.id);

    try {
      const response = await api.patch(
        `/admin/interviews/${interview.id}/cancel`,
        { reason: "Cancelled by HR" }
      );

      setNotice(response.data.message || "Interview cancelled.");
      setEmailNotice(
        response.data.emailSent
          ? ""
          : response.data.emailError || "The email notification was not sent."
      );
      await loadData();
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to cancel interview.")
      );
    } finally {
      setCancelingId("");
    }
  };

  const openFeedbackForm = (interview) => {
    clearMessages();
    setFeedbackInterview(interview);
    setFeedbackForm({
      result: interview.result || "PASSED",
      feedback: interview.feedback || ""
    });
  };

  const closeFeedbackForm = () => {
    setFeedbackInterview(null);
    setFeedbackForm(emptyFeedbackForm);
  };

  const handleFeedbackSubmit = async (event) => {
    event.preventDefault();
    clearMessages();

    if (!feedbackForm.feedback.trim()) {
      setActionError("Interview feedback is required.");
      return;
    }

    setSavingFeedback(true);

    try {
      const response = await api.patch(
        `/admin/interviews/${feedbackInterview.id}/complete`,
        {
          result: feedbackForm.result,
          feedback: feedbackForm.feedback.trim()
        }
      );

      setNotice(
        `${response.data.message || "Interview completed."} Application status: ${getStatusLabel(response.data.applicationStatus)}.`
      );
      setEmailNotice(
        response.data.emailSent
          ? ""
          : response.data.emailError || "The email notification was not sent."
      );
      closeFeedbackForm();
      await loadData();
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to complete interview.")
      );
    } finally {
      setSavingFeedback(false);
    }
  };

  const renderActions = (interview) => {
    const active = isActiveInterview(interview);

    return (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`${smallButtonClassName} border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100`}
          onClick={() => openEditForm(interview)}
          disabled={!active || Boolean(cancelingId)}
        >
          Edit
        </button>
        <button
          type="button"
          className={`${smallButtonClassName} border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100`}
          onClick={() => openEditForm(interview)}
          disabled={!active || Boolean(cancelingId)}
        >
          Reschedule
        </button>
        <button
          type="button"
          className={`${smallButtonClassName} border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}
          onClick={() => openFeedbackForm(interview)}
          disabled={interview.status === "CANCELLED" || Boolean(cancelingId)}
        >
          {interview.status === "COMPLETED" ? "Feedback" : "Complete"}
        </button>
        <button
          type="button"
          className={`${smallButtonClassName} border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100`}
          onClick={() => handleCancelInterview(interview)}
          disabled={!active || Boolean(cancelingId)}
        >
          {cancelingId === interview.id ? "Cancelling..." : "Cancel"}
        </button>
      </div>
    );
  };

  const renderInterviewRow = (interview) => (
    <>
      <td className="px-5 py-4 align-top">
        <strong className="block text-sm font-semibold text-slate-900">
          {interview.title}
        </strong>
        <span className="mt-1 block text-xs text-slate-500">
          {interview.round}
        </span>
      </td>
      <td className="px-5 py-4 align-top">
        <span className="block text-sm font-medium text-slate-800">
          {interview.application?.candidate?.name || "N/A"}
        </span>
        <span className="mt-1 block text-xs text-slate-500">
          {interview.application?.jobVacancy?.title || "N/A"}
        </span>
      </td>
      <td className="whitespace-nowrap px-5 py-4 align-top text-sm text-slate-700">
        {formatInterviewWindow(interview)}
      </td>
      <td className="px-5 py-4 align-top">
        <StatusBadge status={interview.status} />
        <span className="mt-2 block text-xs text-slate-500">
          {getStatusLabel(interview.type)}
        </span>
      </td>
      <td className="px-5 py-4 align-top text-sm text-slate-700">
        {getInterviewerName(interview)}
      </td>
      <td className="px-5 py-4 align-top">
        {interview.result ? (
          <StatusBadge status={interview.result} />
        ) : (
          <span className="text-xs text-slate-400">Not recorded</span>
        )}
      </td>
      <td className="px-5 py-4 align-top">{renderActions(interview)}</td>
    </>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Interviews
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Schedule, reschedule and record outcomes for candidate interviews.
          </p>
        </div>
        <button
          type="button"
          className={primaryButtonClassName}
          onClick={openScheduleForm}
          disabled={applications.length === 0}
          title={
            applications.length === 0
              ? "Shortlist a candidate before scheduling an interview"
              : "Schedule a new interview"
          }
        >
          Schedule Interview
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

      {!loading && !error && (
        <section className={`${cardClassName} p-4 sm:p-5`}>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {[
                ["upcoming", "Upcoming"],
                ["completed", "Completed"],
                ["cancelled", "Cancelled"],
                ["all", "All"]
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    filter === value
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                  onClick={() => setFilter(value)}
                >
                  {label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      filter === value
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600"
                    }`}
                  >
                    {filterCounts[value]}
                  </span>
                </button>
              ))}
            </div>
            <div className="w-full lg:w-72">
              <input
                className={inputBaseClassName}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search interviews"
                aria-label="Search interviews"
              />
            </div>
          </div>
        </section>
      )}

      {loading && (
        <StateMessage
          variant="loading"
          title="Loading interviews"
          message="Fetching interviews, applications and interviewers."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="Interviews unavailable"
          message={error}
          action={
            <button
              type="button"
              className={secondaryButtonClassName}
              onClick={loadData}
            >
              Try again
            </button>
          }
        />
      )}

      {!loading && !error && (
        <section className={cardClassName}>
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">
              {filter === "upcoming"
                ? "Upcoming interviews"
                : filter === "completed"
                  ? "Completed interviews"
                  : filter === "cancelled"
                    ? "Cancelled interviews"
                    : "All interviews"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Showing {filteredInterviews.length} of {interviews.length}
            </p>
          </div>

          {filteredInterviews.length === 0 ? (
            <StateMessage
              title="No interviews to display"
              message={
                applications.length === 0
                  ? "Shortlist a candidate first, then schedule an interview."
                  : "Try another filter or schedule a new interview."
              }
            />
          ) : (
            <>
              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[72rem] divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className={tableHeaderClassName}>Interview</th>
                      <th className={tableHeaderClassName}>Candidate</th>
                      <th className={tableHeaderClassName}>Date & time</th>
                      <th className={tableHeaderClassName}>Status</th>
                      <th className={tableHeaderClassName}>Interviewer</th>
                      <th className={tableHeaderClassName}>Result</th>
                      <th className={tableHeaderClassName}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredInterviews.map((interview) => (
                      <tr
                        className="transition-colors hover:bg-slate-50/70"
                        key={interview.id}
                      >
                        {renderInterviewRow(interview)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 xl:hidden">
                {filteredInterviews.map((interview) => (
                  <div className="space-y-3 p-5" key={interview.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <strong className="block text-sm font-semibold text-slate-900">
                          {interview.title}
                        </strong>
                        <span className="mt-1 block text-xs text-slate-500">
                          {interview.round}
                        </span>
                      </div>
                      <StatusBadge status={interview.status} />
                    </div>
                    <div className="grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                      <p>
                        <span className="font-semibold">Candidate:</span>{" "}
                        {interview.application?.candidate?.name || "N/A"}
                      </p>
                      <p>
                        <span className="font-semibold">Vacancy:</span>{" "}
                        {interview.application?.jobVacancy?.title || "N/A"}
                      </p>
                      <p>
                        <span className="font-semibold">When:</span>{" "}
                        {formatInterviewWindow(interview)}
                      </p>
                      <p>
                        <span className="font-semibold">Interviewer:</span>{" "}
                        {getInterviewerName(interview)}
                      </p>
                    </div>
                    {renderActions(interview)}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 px-4 py-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={editingInterview ? "Edit interview" : "Schedule interview"}
        >
          <form
            className="w-full max-w-4xl space-y-5 rounded-xl bg-white p-5 shadow-xl ring-1 ring-slate-200 sm:p-6"
            onSubmit={handleFormSubmit}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {editingInterview ? "Edit interview" : "Schedule interview"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {editingInterview
                    ? "Update details or reschedule this interview."
                    : "Choose a shortlisted application and set the interview details."}
                </p>
              </div>
              <button
                type="button"
                className={secondaryButtonClassName}
                onClick={closeForm}
              >
                Close
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Application
                </span>
                <select
                  className={fieldClassName}
                  name="applicationId"
                  value={form.applicationId}
                  onChange={handleFormChange}
                  required
                  disabled={Boolean(editingInterview)}
                >
                  <option value="">Select an application</option>
                  {applications.map((application) => (
                    <option key={application.id} value={application.id}>
                      {application.candidate?.name || "Candidate"} —{" "}
                      {application.jobVacancy?.title || "Vacancy"} (
                      {getStatusLabel(application.status)})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Interview title
                </span>
                <input
                  className={fieldClassName}
                  name="title"
                  value={form.title}
                  onChange={handleFormChange}
                  placeholder="Technical interview"
                  required
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Interview round
                </span>
                <input
                  className={fieldClassName}
                  name="round"
                  value={form.round}
                  onChange={handleFormChange}
                  placeholder="First Round"
                  required
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">Date</span>
                <input
                  className={fieldClassName}
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Interview type
                </span>
                <select
                  className={fieldClassName}
                  name="type"
                  value={form.type}
                  onChange={handleFormChange}
                >
                  {INTERVIEW_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {getStatusLabel(type)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Start time
                </span>
                <input
                  className={fieldClassName}
                  type="time"
                  name="startTime"
                  value={form.startTime}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  End time
                </span>
                <input
                  className={fieldClassName}
                  type="time"
                  name="endTime"
                  value={form.endTime}
                  onChange={handleFormChange}
                  required
                />
              </label>

              {form.type === "ONLINE" ? (
                <label className="block sm:col-span-2">
                  <span className="text-sm font-medium text-slate-700">
                    Meeting URL
                  </span>
                  <input
                    className={fieldClassName}
                    type="url"
                    name="meetingUrl"
                    value={form.meetingUrl}
                    onChange={handleFormChange}
                    placeholder="https://meet.example.com/interview"
                    required
                  />
                </label>
              ) : (
                <label className="block sm:col-span-2">
                  <span className="text-sm font-medium text-slate-700">
                    Physical location
                  </span>
                  <input
                    className={fieldClassName}
                    name="location"
                    value={form.location}
                    onChange={handleFormChange}
                    placeholder="Head office, Meeting Room 2"
                    required
                  />
                </label>
              )}

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Interviewer account
                </span>
                <select
                  className={fieldClassName}
                  name="interviewerId"
                  value={form.interviewerId}
                  onChange={handleFormChange}
                >
                  <option value="">No linked account</option>
                  {interviewers.map((interviewer) => (
                    <option key={interviewer.id} value={interviewer.id}>
                      {interviewer.name} ({interviewer.email})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">
                  Interviewer name
                </span>
                <input
                  className={fieldClassName}
                  name="interviewerName"
                  value={form.interviewerName}
                  onChange={handleFormChange}
                  placeholder="Optional for external interviewers"
                  disabled={Boolean(form.interviewerId)}
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Candidate instructions
                </span>
                <textarea
                  className={`${fieldClassName} resize-y`}
                  name="instructions"
                  value={form.instructions}
                  onChange={handleFormChange}
                  rows="3"
                  placeholder="Preparation notes shared with the candidate"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">
                  Internal notes
                </span>
                <textarea
                  className={`${fieldClassName} resize-y`}
                  name="internalNotes"
                  value={form.internalNotes}
                  onChange={handleFormChange}
                  rows="3"
                  placeholder="Private notes for the HR team"
                />
              </label>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                className={secondaryButtonClassName}
                onClick={closeForm}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={primaryButtonClassName}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingInterview
                    ? "Save interview"
                    : "Schedule interview"}
              </button>
            </div>
          </form>
        </div>
      )}

      {feedbackInterview && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 px-4 py-8 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Interview feedback"
        >
          <form
            className="w-full max-w-2xl space-y-5 rounded-xl bg-white p-5 shadow-xl ring-1 ring-slate-200 sm:p-6"
            onSubmit={handleFeedbackSubmit}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Record interview outcome
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {feedbackInterview.title} —{" "}
                  {feedbackInterview.application?.candidate?.name || "Candidate"}
                </p>
              </div>
              <button
                type="button"
                className={secondaryButtonClassName}
                onClick={closeFeedbackForm}
              >
                Close
              </button>
            </div>

            <label className="block">
              <span className="text-sm font-medium text-slate-700">Result</span>
              <select
                className={fieldClassName}
                value={feedbackForm.result}
                onChange={(event) =>
                  setFeedbackForm((current) => ({
                    ...current,
                    result: event.target.value
                  }))
                }
              >
                {INTERVIEW_RESULTS.map((result) => (
                  <option key={result} value={result}>
                    {getStatusLabel(result)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-700">
                Feedback
              </span>
              <textarea
                className={`${fieldClassName} resize-y`}
                rows="6"
                value={feedbackForm.feedback}
                onChange={(event) =>
                  setFeedbackForm((current) => ({
                    ...current,
                    feedback: event.target.value
                  }))
                }
                placeholder="Summarize the candidate's performance"
                required
              />
            </label>

            <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                className={secondaryButtonClassName}
                onClick={closeFeedbackForm}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={primaryButtonClassName}
                disabled={savingFeedback}
              >
                {savingFeedback ? "Saving..." : "Complete interview"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default HRInterviews;
