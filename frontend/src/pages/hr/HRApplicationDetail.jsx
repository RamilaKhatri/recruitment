import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import {
  UPDATABLE_APPLICATION_STATUSES,
  formatAmount,
  formatDate,
  formatDateTime,
  getStatusLabel
} from "../../constants/hr";
import ResumeLink from "../../components/hr/ResumeLink";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";

const primaryButtonClassName =
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const textLinkClassName =
  "inline-flex items-center rounded text-sm font-semibold text-indigo-600 transition hover:text-indigo-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

const fieldClassName =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100";

const cardClassName = "rounded-xl bg-white shadow-sm ring-1 ring-slate-200";

const cardHeaderClassName =
  "border-b border-slate-200 px-5 py-4";

const cardTitleClassName = "text-base font-semibold text-slate-900";

const cardDescriptionClassName = "mt-1 text-sm text-slate-500";

const successAlertClassName =
  "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800";

const errorAlertClassName =
  "rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800";

const detailListClassName = "divide-y divide-slate-100 px-5";

const detailItemClassName =
  "flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between";

const detailLabelClassName =
  "text-xs font-medium uppercase tracking-wide text-slate-500";

const detailValueClassName = "text-sm text-slate-900 sm:text-right";

function HRApplicationDetail() {
  const { id } = useParams();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const fetchApplication = useCallback(
    async () => {
      try {
        const response = await api.get(`/admin/applications/${id}`);
        setApplication(response.data.application || null);
        setError("");
      } catch (requestError) {
        setError(
          getErrorMessage(
            requestError,
            "Unable to load application details."
          )
        );
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    queueMicrotask(() => {
      fetchApplication();
    });
  }, [fetchApplication]);

  const handleStatusChange = async (event) => {
    const nextStatus = event.target.value;

    if (!application || nextStatus === application.status) return;

    const confirmed = window.confirm(
      `Change this application status to ${getStatusLabel(nextStatus)}?`
    );

    if (!confirmed) return;

    setSavingStatus(true);
    setNotice("");
    setActionError("");

    try {
      await api.patch(`/admin/applications/${id}/status`, {
        status: nextStatus
      });

      await fetchApplication();
      setNotice("Application status updated.");
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to update application status.")
      );
    } finally {
      setSavingStatus(false);
    }
  };

  const handleAddNote = async (event) => {
    event.preventDefault();

    const content = noteContent.trim();

    if (!content) return;

    const confirmed = window.confirm("Add this note to the application?");

    if (!confirmed) return;

    setSavingNote(true);
    setNotice("");
    setActionError("");

    try {
      await api.post(`/admin/applications/${id}/notes`, { content });
      setNoteContent("");
      await fetchApplication();
      setNotice("Internal HR note added.");
    } catch (requestError) {
      setActionError(
        getErrorMessage(requestError, "Unable to add HR note.")
      );
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link className={`${textLinkClassName} mb-2`} to="/hr/applications">
            Back to applications
          </Link>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            {application?.candidate?.name || "Application details"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {application?.jobVacancy?.title || "Candidate application record"}
          </p>
        </div>
        {application && <StatusBadge status={application.status} />}
      </div>

      {loading && (
        <StateMessage
          variant="loading"
          title="Loading application"
          message="Fetching candidate details and HR notes."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="Application unavailable"
          message={error}
          action={
            <button
              type="button"
              className={secondaryButtonClassName}
              onClick={() => {
                setLoading(true);
                fetchApplication();
              }}
            >
              Try again
            </button>
          }
        />
      )}

      {!loading && !error && !application && (
        <StateMessage
          title="Application not found"
          message="This application may have been removed."
        />
      )}

      {!loading && !error && application && (
        <>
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

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="space-y-6 xl:col-span-2">
              <section className={cardClassName}>
                <div className={cardHeaderClassName}>
                  <h3 className={cardTitleClassName}>Cover letter</h3>
                  <p className={cardDescriptionClassName}>
                    Candidate statement for this vacancy.
                  </p>
                </div>
                {application.coverLetter ? (
                  <p className="whitespace-pre-wrap px-5 py-5 text-sm leading-relaxed text-slate-700">
                    {application.coverLetter}
                  </p>
                ) : (
                  <div className="px-5 pb-5">
                    <StateMessage
                      title="No cover letter"
                      message="The candidate did not provide a cover letter."
                    />
                  </div>
                )}
              </section>

              <section className={cardClassName}>
                <div className={cardHeaderClassName}>
                  <h3 className={cardTitleClassName}>Resume</h3>
                  <p className={cardDescriptionClassName}>
                    Uploaded PDF from the candidate.
                  </p>
                </div>
                <div className="px-5 py-5">
                  <ResumeLink url={application.resumeUrl} />
                </div>
              </section>

              <section className={cardClassName}>
                <div className={cardHeaderClassName}>
                  <h3 className={cardTitleClassName}>Internal HR notes</h3>
                  <p className={cardDescriptionClassName}>
                    Private notes visible only to HR staff.
                  </p>
                </div>

                <form className="space-y-4 px-5 py-5" onSubmit={handleAddNote}>
                  <label className="block">
                    <span className="text-sm font-medium text-slate-700">
                      Add a note
                    </span>
                    <textarea
                      className={`${fieldClassName} resize-y`}
                      rows="3"
                      value={noteContent}
                      placeholder="Write an internal assessment..."
                      onChange={(event) => setNoteContent(event.target.value)}
                    />
                  </label>
                  <button
                    type="submit"
                    className={primaryButtonClassName}
                    disabled={savingNote || !noteContent.trim()}
                  >
                    {savingNote ? "Adding note..." : "Add note"}
                  </button>
                </form>

                {application.hrNotes?.length ? (
                  <ul className="divide-y divide-slate-100 border-t border-slate-200 px-5">
                    {application.hrNotes.map((note) => (
                      <li className="py-4" key={note.id}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-sm font-semibold text-slate-900">
                            {note.author?.name || "HR administrator"}
                          </strong>
                          <span className="text-xs text-slate-500">
                            {formatDateTime(note.createdAt)}
                          </span>
                        </div>
                        <span className="mt-1 block text-xs text-slate-500">
                          {note.author?.email || ""}
                        </span>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                          {note.content}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="px-5 pb-5">
                    <StateMessage
                      title="No internal notes"
                      message="Add the first note for this application."
                    />
                  </div>
                )}
              </section>
            </div>

            <div className="space-y-6">
              <section className={cardClassName}>
                <div className={cardHeaderClassName}>
                  <h3 className={cardTitleClassName}>Status management</h3>
                  <p className={cardDescriptionClassName}>
                    Update the hiring stage.
                  </p>
                </div>

                <div className="px-5 py-5">
                  <label className="block">
                    <span className="text-sm font-medium text-slate-700">
                      Current status
                    </span>
                    <select
                      className={fieldClassName}
                      value={application.status}
                      disabled={savingStatus}
                      onChange={handleStatusChange}
                    >
                      {!UPDATABLE_APPLICATION_STATUSES.includes(
                        application.status
                      ) && (
                        <option value={application.status}>
                          {getStatusLabel(application.status)} (current)
                        </option>
                      )}
                      {UPDATABLE_APPLICATION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {getStatusLabel(status)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="mt-2 text-xs text-slate-500">
                    {savingStatus
                      ? "Updating status..."
                      : "Only the statuses supported by the backend are shown."}
                  </p>
                </div>
              </section>

              <section className={cardClassName}>
                <div className={cardHeaderClassName}>
                  <h3 className={cardTitleClassName}>Candidate</h3>
                  <p className={cardDescriptionClassName}>
                    Contact details from the applicant profile.
                  </p>
                </div>
                <dl className={detailListClassName}>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Name</dt>
                    <dd className={detailValueClassName}>
                      {application.candidate?.name || "N/A"}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Email</dt>
                    <dd className={detailValueClassName}>
                      {application.candidate?.email || "N/A"}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Phone</dt>
                    <dd className={detailValueClassName}>
                      {application.candidate?.phone || "N/A"}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className={cardClassName}>
                <div className={cardHeaderClassName}>
                  <h3 className={cardTitleClassName}>Applied job</h3>
                  <p className={cardDescriptionClassName}>
                    Vacancy details for this application.
                  </p>
                </div>
                <dl className={detailListClassName}>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Title</dt>
                    <dd className={detailValueClassName}>
                      {application.jobVacancy?.title || "N/A"}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Department</dt>
                    <dd className={detailValueClassName}>
                      {application.jobVacancy?.department?.name || "N/A"}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Location</dt>
                    <dd className={detailValueClassName}>
                      {application.jobVacancy?.location || "N/A"}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Employment</dt>
                    <dd className={detailValueClassName}>
                      {getStatusLabel(application.jobVacancy?.employmentType)}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Salary range</dt>
                    <dd className={detailValueClassName}>
                      {application.jobVacancy?.salaryRange || "N/A"}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Deadline</dt>
                    <dd className={detailValueClassName}>
                      {formatDate(application.jobVacancy?.deadline)}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Vacancy status</dt>
                    <dd className={detailValueClassName}>
                      {getStatusLabel(application.jobVacancy?.status)}
                    </dd>
                  </div>
                </dl>
                {application.jobVacancy?.description && (
                  <div className="border-t border-slate-100 px-5 py-4">
                    <dt className={detailLabelClassName}>Description</dt>
                    <dd className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                      {application.jobVacancy.description}
                    </dd>
                  </div>
                )}
              </section>

              <section className={cardClassName}>
                <div className={cardHeaderClassName}>
                  <h3 className={cardTitleClassName}>Application details</h3>
                  <p className={cardDescriptionClassName}>
                    Submitted information.
                  </p>
                </div>
                <dl className={detailListClassName}>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Experience</dt>
                    <dd className={detailValueClassName}>
                      {application.experienceLevel || "N/A"}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Expected salary</dt>
                    <dd className={detailValueClassName}>
                      {formatAmount(application.expectedSalary)}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Submitted</dt>
                    <dd className={detailValueClassName}>
                      {formatDateTime(application.submittedAt)}
                    </dd>
                  </div>
                  <div className={detailItemClassName}>
                    <dt className={detailLabelClassName}>Last updated</dt>
                    <dd className={detailValueClassName}>
                      {formatDateTime(application.updatedAt)}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className={cardClassName}>
                <div className={cardHeaderClassName}>
                  <h3 className={cardTitleClassName}>Application history</h3>
                  <p className={cardDescriptionClassName}>
                    Activity available from this application record.
                  </p>
                </div>
                <ol className="space-y-4 px-5 py-5">
                  <li className="flex gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        Application submitted
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatDateTime(application.submittedAt)}
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        Current status: {getStatusLabel(application.status)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Updated {formatDateTime(application.updatedAt)}
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-400" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {application.hrNotes?.length || 0} internal HR note
                        {application.hrNotes?.length === 1 ? "" : "s"}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Notes are listed with their author and creation date.
                      </p>
                    </div>
                  </li>
                </ol>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default HRApplicationDetail;
