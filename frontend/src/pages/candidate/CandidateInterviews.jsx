import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import {
  formatDateTime,
  formatTime,
  getStatusLabel
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";

const filters = [
  { id: "all", label: "All" },
  { id: "upcoming", label: "Upcoming" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" }
];

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

function CandidateInterviews() {
  const [interviews, setInterviews] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/candidate/interviews", {
        params: { filter }
      });

      setInterviews(response.data.interviews || []);
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to load your interviews.")
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    queueMicrotask(() => {
      loadData();
    });
  }, [loadData]);

  const openInterview = (interview) => {
    setSearchParams({ interview: interview.id });
  };

  const closeInterview = () => {
    setSearchParams({});
  };

  const selectedInterview = interviews.find(
    (interview) => interview.id === searchParams.get("interview")
  );

  const renderInterview = (interview) => (
    <article
      key={interview.id}
      role="button"
      tabIndex={0}
      onClick={() => openInterview(interview)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openInterview(interview);
        }
      }}
      className="cursor-pointer rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">
              {interview.title}
            </h2>
            <StatusBadge status={interview.status} />
          </div>
          <p className="mt-1 text-sm font-medium text-indigo-700">
            {interview.application?.jobVacancy?.title || "Job application"}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Round {interview.round} · {getStatusLabel(interview.type)}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
            <span>{formatDateTime(interview.startsAt)}</span>
            <span>
              {formatTime(interview.startsAt)} - {formatTime(interview.endsAt)}
            </span>
            <span>
              {interview.type === "ONLINE"
                ? "Online interview"
                : interview.location || "In-person interview"}
            </span>
          </div>
        </div>
        <span className="shrink-0 text-sm font-semibold text-indigo-600">
          View details →
        </span>
      </div>
    </article>
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          Candidate portal
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">
          My Interviews
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review scheduled interviews, results, and interview instructions.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                filter === item.id
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <StateMessage
          variant="error"
          title="Unable to load interviews"
          message={error}
          action={
            <button
              type="button"
              onClick={loadData}
              className={secondaryButtonClassName}
            >
              Try again
            </button>
          }
        />
      )}

      {loading ? (
        <StateMessage
          variant="loading"
          title="Loading interviews"
          message="Please wait while we fetch your interview schedule."
        />
      ) : (
        <>
          {interviews.length ? (
            <div className="space-y-4">{interviews.map(renderInterview)}</div>
          ) : (
            !error && (
              <StateMessage
                variant="empty"
                title="No interviews found"
                message="Interviews for your applications will appear here once they are scheduled."
              />
            )
          )}
        </>
      )}

      {selectedInterview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-8 backdrop-blur-sm"
          role="presentation"
          onClick={closeInterview}
        >
          <section
            className="max-h-full w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedInterview.title} details`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Interview details
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-900">
                  {selectedInterview.title}
                </h2>
              </div>
              <StatusBadge status={selectedInterview.status} />
            </div>

            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Role
                </dt>
                <dd className="mt-1 text-sm text-slate-800">
                  {selectedInterview.application?.jobVacancy?.title || "N/A"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Round
                </dt>
                <dd className="mt-1 text-sm text-slate-800">
                  {selectedInterview.round}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Date and time
                </dt>
                <dd className="mt-1 text-sm text-slate-800">
                  {formatDateTime(selectedInterview.startsAt)} ·{" "}
                  {formatTime(selectedInterview.startsAt)} -{" "}
                  {formatTime(selectedInterview.endsAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Interviewer
                </dt>
                <dd className="mt-1 text-sm text-slate-800">
                  {selectedInterview.interviewer?.name ||
                    selectedInterview.interviewerName ||
                    "HR Team"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Venue
                </dt>
                <dd className="mt-1 text-sm text-slate-800">
                  {selectedInterview.type === "ONLINE"
                    ? selectedInterview.meetingUrl || "Link unavailable"
                    : selectedInterview.location || "Location unavailable"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Result
                </dt>
                <dd className="mt-1 text-sm text-slate-800">
                  {selectedInterview.result
                    ? getStatusLabel(selectedInterview.result)
                    : "Pending"}
                </dd>
              </div>
            </dl>

            {selectedInterview.instructions && (
              <div className="mt-6 rounded-lg bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Instructions
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                  {selectedInterview.instructions}
                </p>
              </div>
            )}

            {selectedInterview.feedback && (
              <div className="mt-4 rounded-lg bg-indigo-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
                  Feedback
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-indigo-900">
                  {selectedInterview.feedback}
                </p>
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={closeInterview}
                className={secondaryButtonClassName}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default CandidateInterviews;
