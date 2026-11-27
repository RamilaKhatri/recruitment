import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FileText,
  MapPin,
  Search,
  Wallet
} from "lucide-react";

import api, { getErrorMessage } from "../utils/api";
import { formatDate, getStatusLabel } from "../constants/hr";
import { getToken } from "../utils/auth";

const WITHDRAWABLE_STATUSES = ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED"];
const ACTIVE_STATUSES = ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW"];

const statusTones = {
  SUBMITTED: "bg-[#E8F2EC] text-[#205C46]",
  UNDER_REVIEW: "bg-amber-50 text-[#D69B42]",
  SHORTLISTED: "bg-[#E8F2EC] text-[#347653]",
  INTERVIEW: "bg-[#E8F2EC] text-[#205C46]",
  SELECTED: "bg-emerald-50 text-[#258653]",
  REJECTED: "bg-red-50 text-[#D9534F]",
  WITHDRAWN: "bg-slate-100 text-[#829087]"
};

const statusRanks = {
  SUBMITTED: 0,
  UNDER_REVIEW: 1,
  SHORTLISTED: 2,
  INTERVIEW: 3,
  SELECTED: 4
};

const journeyStages = ["Submitted", "Under review", "Shortlisted", "Interview", "Offer"];

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
        statusTones[status] || "bg-slate-100 text-[#51675C]"
      }`}
    >
      {getStatusLabel(status)}
    </span>
  );
}

function MyApplication() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [withdrawError, setWithdrawError] = useState("");
  const [withdrawSuccess, setWithdrawSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [expandedId, setExpandedId] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();
  const token = getToken();

  useEffect(() => {
    const fetchApplications = async () => {
      if (!token) {
        setError("Please login first.");
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/applications/my");
        const data = response.data;

        if (!data.success) {
          throw new Error(data.message || "Unable to retrieve applications.");
        }

        setApplications(data.applications || []);
      } catch (err) {
        setError(getErrorMessage(err, "Unable to retrieve applications."));
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, [token, location.state?.refreshedAt]);

  const stats = useMemo(
    () => ({
      total: applications.length,
      active: applications.filter((item) => ACTIVE_STATUSES.includes(item.status)).length,
      interviews: applications.filter((item) => item.status === "INTERVIEW").length,
      selected: applications.filter((item) => item.status === "SELECTED").length
    }),
    [applications]
  );

  const visibleApplications = useMemo(() => {
    const term = query.trim().toLowerCase();

    return applications.filter((application) => {
      const searchable = [
        application.jobVacancy?.title,
        application.jobVacancy?.location,
        application.jobVacancy?.department?.name,
        application.status,
        application.experienceLevel
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && ACTIVE_STATUSES.includes(application.status)) ||
        (statusFilter === "CLOSED" &&
          ["REJECTED", "WITHDRAWN", "SELECTED"].includes(application.status)) ||
        application.status === statusFilter;

      return (!term || searchable.includes(term)) && matchesStatus;
    });
  }, [applications, query, statusFilter]);

  const handleWithdraw = async (application) => {
    const confirmed = window.confirm(
      `Withdraw your application for ${application.jobVacancy?.title || "this job"}?`
    );

    if (!confirmed) return;

    setWithdrawError("");
    setWithdrawSuccess("");
    setWithdrawingId(application.id);

    try {
      const response = await api.patch(`/applications/${application.id}/withdraw`);
      const data = response.data;

      if (!data.success) {
        throw new Error(data.message || "Unable to withdraw application.");
      }

      setApplications((current) =>
        current.map((item) =>
          item.id === application.id ? { ...item, status: "WITHDRAWN" } : item
        )
      );
      setWithdrawSuccess(data.message || "Application withdrawn successfully.");
    } catch (err) {
      setWithdrawError(getErrorMessage(err, "Unable to withdraw application."));
    } finally {
      setWithdrawingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white p-6 shadow-sm sm:flex sm:items-center sm:justify-between sm:p-8">
        <span className="absolute right-0 top-0 h-28 w-28 rounded-full bg-[#E8F2EC] opacity-70 blur-2xl" aria-hidden="true" />
        <div className="relative space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#347653]">
            Candidate portal
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#233A30] sm:text-3xl">
            My Applications
          </h1>
          <p className="text-sm text-[#829087]">
            Track every application and see where you stand.
          </p>
        </div>
        <button
          onClick={() => navigate("/dashboard")}
          className="relative mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-[#E5EAE7] bg-white px-4 py-2.5 text-sm font-semibold text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653] sm:mt-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </button>
      </section>

      {withdrawError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#D9534F]"
        >
          {withdrawError}
        </div>
      )}

      {withdrawSuccess && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-[#258653]"
        >
          {withdrawSuccess}
        </div>
      )}

      {loading ? (
        <section className="rounded-2xl border border-[#E5EAE7] bg-white p-6 shadow-sm sm:p-8">
          <p role="status" className="text-sm text-[#51675C]">
            Loading applications...
          </p>
        </section>
      ) : error ? (
        <section className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm sm:p-8">
          <p role="alert" className="text-sm text-[#D9534F]">
            {error}
          </p>
        </section>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-[#829087]">Total applications</p>
              <strong className="mt-3 block text-3xl font-semibold text-[#233A30]">{stats.total}</strong>
            </div>
            <div className="rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-[#829087]">In progress</p>
              <strong className="mt-3 block text-3xl font-semibold text-[#205C46]">{stats.active}</strong>
            </div>
            <div className="rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-[#829087]">Interview stage</p>
              <strong className="mt-3 block text-3xl font-semibold text-[#347653]">{stats.interviews}</strong>
            </div>
            <div className="rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-[#829087]">Selected</p>
              <strong className="mt-3 block text-3xl font-semibold text-[#258653]">{stats.selected}</strong>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-sm sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#51675C]">Search applications</span>
                <span className="relative block">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829087]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Job title, location, or status"
                    className="block w-full rounded-lg border-[#E5EAE7] bg-[#F5F7F8] py-2.5 pl-9 pr-3 text-sm text-[#233A30] placeholder:text-[#829087] focus:border-[#347653] focus:outline-none focus:ring-2 focus:ring-[#E8F2EC]"
                  />
                </span>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#51675C]">Status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="block w-full rounded-lg border-[#E5EAE7] bg-[#F5F7F8] px-3 py-2.5 text-sm text-[#233A30] focus:border-[#347653] focus:outline-none focus:ring-2 focus:ring-[#E8F2EC]"
                >
                  <option value="ALL">All applications</option>
                  <option value="ACTIVE">In progress</option>
                  {Object.keys(statusTones).map((status) => (
                    <option key={status} value={status}>
                      {getStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {visibleApplications.length === 0 ? (
            <section className="rounded-2xl border border-dashed border-[#B9D2C4] bg-white p-6 shadow-sm sm:p-8">
              <ClipboardList className="mx-auto h-7 w-7 text-[#829087]" aria-hidden="true" />
              <p className="mt-3 text-center text-sm font-medium text-[#233A30]">
                {applications.length === 0
                  ? "You have not applied for any jobs yet."
                  : "No applications match your filters."}
              </p>
              <p className="mt-1 text-center text-xs text-[#829087]">
                {applications.length === 0
                  ? "Browse open roles to submit your first application."
                  : "Try a different search or status."}
              </p>
              {applications.length === 0 && (
                <button
                  type="button"
                  onClick={() => navigate("/jobs")}
                  className="mx-auto mt-4 block rounded-lg bg-[#205C46] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#173F31]"
                >
                  Browse Jobs
                </button>
              )}
            </section>
          ) : (
            <section className="grid gap-5 xl:grid-cols-2">
              {visibleApplications.map((application) => {
                const stage = statusRanks[application.status] ?? 0;
                const expanded = expandedId === application.id;

                return (
                  <article
                    key={application.id}
                    className="rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F2EC] text-[#205C46]">
                          <BriefcaseBusiness className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h2 className="truncate text-sm font-semibold text-[#233A30]">
                            {application.jobVacancy?.title || "Job Title"}
                          </h2>
                          <p className="mt-0.5 truncate text-xs text-[#829087]">
                            {application.jobVacancy?.department?.name || "Department not specified"}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={application.status} />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#51675C]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#829087]" aria-hidden="true" />
                        {application.jobVacancy?.location || "Location not specified"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5 text-[#829087]" aria-hidden="true" />
                        Applied {formatDate(application.submittedAt)}
                      </span>
                    </div>

                    <div className="mt-5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-medium text-[#51675C]">Application journey</p>
                        <p className="text-xs font-semibold text-[#205C46]">
                          {getStatusLabel(application.status)}
                        </p>
                      </div>
                      <ol className="mt-3 grid grid-cols-5 gap-1">
                        {journeyStages.map((label, index) => (
                          <li key={label} className="text-center">
                            <span
                              className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold ${
                                index <= stage
                                  ? "bg-[#205C46] text-white"
                                  : "bg-[#F5F7F8] text-[#829087] ring-1 ring-[#E5EAE7]"
                              }`}
                            >
                              {index <= stage ? (
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                index + 1
                              )}
                            </span>
                            <span className="mt-1 block truncate text-[10px] text-[#829087]">{label}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E5EAE7] pt-4">
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : application.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAE7] px-3 py-2 text-xs font-semibold text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46]"
                      >
                        Details
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                      {application.resumeUrl && (
                        <a
                          href={application.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAE7] px-3 py-2 text-xs font-semibold text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46]"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          Resume
                        </a>
                      )}
                      {WITHDRAWABLE_STATUSES.includes(application.status) && (
                        <button
                          type="button"
                          onClick={() => handleWithdraw(application)}
                          disabled={withdrawingId === application.id}
                          className="ml-auto rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-[#D9534F] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {withdrawingId === application.id ? "Withdrawing..." : "Withdraw"}
                        </button>
                      )}
                    </div>

                    {expanded && (
                      <div className="mt-4 grid gap-3 rounded-xl bg-[#F5F7F8] p-4 text-xs sm:grid-cols-2">
                        <div>
                          <p className="font-medium text-[#829087]">Experience level</p>
                          <p className="mt-1 text-[#233A30]">
                            {application.experienceLevel || "Not specified"}
                          </p>
                        </div>
                        <div>
                          <p className="font-medium text-[#829087]">Expected salary</p>
                          <p className="mt-1 inline-flex items-center gap-1 text-[#233A30]">
                            <Wallet className="h-3.5 w-3.5 text-[#829087]" aria-hidden="true" />
                            {application.expectedSalary || "Not specified"}
                          </p>
                        </div>
                        <div className="sm:col-span-2">
                          <p className="font-medium text-[#829087]">Cover letter</p>
                          <p className="mt-1 whitespace-pre-line leading-5 text-[#51675C]">
                            {application.coverLetter || "No cover letter submitted."}
                          </p>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default MyApplication;
