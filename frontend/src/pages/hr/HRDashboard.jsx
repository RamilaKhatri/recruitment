import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarDays,
  ChevronRight,
  FileText,
  RefreshCw,
  Search,
  UserCheck
} from "lucide-react";

import api, { getErrorMessage } from "../../utils/api";
import {
  APPLICATION_STATUSES,
  formatDate,
  formatTime,
  getStatusLabel
} from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";
import StatusBadge from "../../components/hr/StatusBadge";
import {
  HRCard,
  HRCardHeader,
  HRPageHeader,
  HRProgressBar,
  HRStatCard
} from "../../components/hr/HRUI";

const secondaryButtonClassName =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-hr-border bg-hr-surface px-4 py-2.5 text-sm font-semibold text-hr-muted-strong shadow-sm transition hover:bg-hr-background focus:outline-none focus-visible:ring-2 focus-visible:ring-hr-secondary disabled:cursor-not-allowed disabled:opacity-60";

const textLinkClassName =
  "inline-flex items-center gap-1 rounded text-xs font-semibold text-hr-primary transition hover:text-hr-primary-dark hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-hr-secondary";

const inputClassName =
  "w-full rounded-xl border border-hr-border bg-hr-surface py-2.5 pl-9 pr-3 text-sm text-hr-text outline-none transition placeholder:text-hr-muted focus:border-hr-secondary focus:ring-2 focus:ring-hr-surface-muted";

const selectClassName =
  "w-full rounded-xl border border-hr-border bg-hr-surface px-3 py-2.5 text-sm text-hr-text outline-none transition focus:border-hr-secondary focus:ring-2 focus:ring-hr-surface-muted";

const pipelineStatuses = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED"
];

const pipelineTones = {
  SUBMITTED: "primary",
  UNDER_REVIEW: "secondary",
  SHORTLISTED: "warning",
  INTERVIEW: "warning",
  SELECTED: "success",
  REJECTED: "danger"
};

const relativeTime = (value) => {
  if (!value) return "";

  const timestamp = new Date(value).getTime();

  if (Number.isNaN(timestamp)) return "";

  const difference = Date.now() - timestamp;
  const minutes = Math.floor(difference / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${days}d ago`;

  return formatDate(value);
};

const activityTarget = (notification) => {
  const type = String(notification?.type || "");
  const id = notification?.relatedEntityId || notification?.relatedApplicationId;

  if (type.includes("ONBOARDING")) {
    return id ? `/hr/onboarding/${encodeURIComponent(id)}` : "/hr/onboarding";
  }

  if (type.includes("OFFER")) {
    return id ? `/hr/offers?offer=${encodeURIComponent(id)}` : "/hr/offers";
  }

  if (type.includes("APPLICATION")) {
    return id ? `/hr/applications/${encodeURIComponent(id)}` : "/hr/applications";
  }

  if (type.includes("CANDIDATE")) return "/hr/applications";

  return "/hr/notifications";
};

const interviewWindow = (interview) =>
  `${formatDate(interview.startsAt)} · ${formatTime(interview.startsAt)}`;

function HRDashboard() {
  const [applications, setApplications] = useState([]);
  const [vacancies, setVacancies] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [activity, setActivity] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);

    try {
      const [applicationsResult, vacanciesResult, interviewsResult, activityResult] =
        await Promise.allSettled([
          api.get("/admin/applications"),
          api.get("/admin/vacancies"),
          api.get("/admin/interviews"),
          api.get("/hr/notifications", {
            params: { filter: "all", page: 1, limit: 5 }
          })
        ]);

      if (applicationsResult.status === "rejected") {
        throw applicationsResult.reason;
      }

      if (vacanciesResult.status === "rejected") {
        throw vacanciesResult.reason;
      }

      setApplications(applicationsResult.value.data.applications || []);
      setVacancies(vacanciesResult.value.data.vacancies || []);
      setInterviews(
        interviewsResult.status === "fulfilled"
          ? interviewsResult.value.data.interviews || []
          : []
      );
      setActivity(
        activityResult.status === "fulfilled"
          ? activityResult.value.data.notifications || []
          : []
      );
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

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) setNow(Date.now());
    });

    const timer = setInterval(() => setNow(Date.now()), 60000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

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

  const stats = useMemo(
    () => [
      {
        label: "Open Vacancies",
        value: vacancies.filter((vacancy) => vacancy.status === "PUBLISHED").length,
        hint: "Published and accepting applications",
        icon: Briefcase,
        tone: "primary"
      },
      {
        label: "Total Applications",
        value: applications.length,
        hint: "Candidate submissions received",
        icon: FileText,
        tone: "secondary"
      },
      {
        label: "Shortlisted Candidates",
        value: statusCounts.SHORTLISTED || 0,
        hint: "Ready for interview stage",
        icon: UserCheck,
        tone: "warning"
      },
      {
        label: "Selected Candidates",
        value: statusCounts.SELECTED || 0,
        hint: "Marked as selected",
        icon: BadgeCheck,
        tone: "success"
      }
    ],
    [applications.length, statusCounts, vacancies]
  );

  const pipeline = useMemo(
    () =>
      pipelineStatuses.map((status) => ({
        status,
        label: getStatusLabel(status),
        count: statusCounts[status] || 0
      })),
    [statusCounts]
  );
  const pipelineMax = Math.max(1, ...pipeline.map((stage) => stage.count));

  const departmentRows = useMemo(() => {
    const grouped = new Map();

    applications.forEach((application) => {
      const name =
        application.jobVacancy?.department?.name || "Unassigned department";

      grouped.set(name, (grouped.get(name) || 0) + 1);
    });

    return [...grouped.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((first, second) => second.count - first.count);
  }, [applications]);
  const departmentMax = Math.max(
    1,
    ...departmentRows.map((department) => department.count)
  );

  const visibleApplications = useMemo(() => {
    const term = search.trim().toLowerCase();

    return applications.filter((application) => {
      const matchesSearch =
        !term ||
        [
          application.candidate?.name,
          application.candidate?.email,
          application.jobVacancy?.title
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));
      const matchesStatus =
        !statusFilter || application.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [applications, search, statusFilter]);

  const upcomingInterviews = useMemo(() => {
    const threshold = now ?? 0;

    return interviews
      .filter(
        (interview) =>
          ["SCHEDULED", "RESCHEDULED"].includes(interview.status) &&
          new Date(interview.startsAt).getTime() >= threshold
      )
      .sort(
        (first, second) =>
          new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime()
      )
      .slice(0, 4);
  }, [interviews, now]);

  return (
    <div className="space-y-6">
      <HRPageHeader
        eyebrow="HR Workspace"
        title="Recruitment Overview"
        description="Track your recruitment activities, candidates and hiring progress."
        actions={
          <button
            type="button"
            className={secondaryButtonClassName}
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        }
      />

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
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Recruitment statistics"
          >
            {stats.map((stat) => (
              <HRStatCard key={stat.label} {...stat} />
            ))}
          </section>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(20rem,0.65fr)]">
            <HRCard>
              <HRCardHeader
                title="Recruitment pipeline"
                description="Candidate distribution across hiring stages."
                icon={Activity}
                action={
                  <Link className={textLinkClassName} to="/hr/applications">
                    View applications
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                }
              />
              <div className="grid gap-5 p-5 sm:grid-cols-2">
                {pipeline.map((stage) => (
                  <div className="space-y-2" key={stage.status}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-hr-muted-strong">
                        {stage.label}
                      </span>
                      <span className="text-sm font-semibold text-hr-text">
                        {stage.count}
                      </span>
                    </div>
                    <HRProgressBar
                      value={stage.count}
                      max={pipelineMax}
                      tone={pipelineTones[stage.status]}
                    />
                  </div>
                ))}
              </div>
            </HRCard>

            <HRCard>
              <HRCardHeader
                title="Department overview"
                description="Applications grouped by vacancy department."
                icon={Building2}
                action={
                  <Link className={textLinkClassName} to="/hr/departments">
                    Manage
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                }
              />
              {departmentRows.length === 0 ? (
                <div className="p-5">
                  <StateMessage
                    title="No department data yet"
                    message="Applications with a department will appear here."
                  />
                </div>
              ) : (
                <div className="max-h-80 space-y-4 overflow-y-auto p-5">
                  {departmentRows.map((department) => (
                    <div className="space-y-2" key={department.name}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="truncate text-sm font-medium text-hr-text-soft">
                          {department.name}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-hr-text">
                          {department.count}
                        </span>
                      </div>
                      <HRProgressBar
                        value={department.count}
                        max={departmentMax}
                        tone="secondary"
                      />
                    </div>
                  ))}
                </div>
              )}
            </HRCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]">
            <HRCard>
              <HRCardHeader
                title="Recent applications"
                description="Search and review the latest candidate submissions."
                icon={FileText}
                action={
                  <Link className={textLinkClassName} to="/hr/applications">
                    View all
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                }
              />
              <div className="grid gap-3 border-b border-hr-border p-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hr-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search candidate or vacancy"
                    aria-label="Search recent applications"
                    className={inputClassName}
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter applications by status"
                  className={selectClassName}
                >
                  <option value="">All statuses</option>
                  {APPLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {getStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </div>

              {visibleApplications.length === 0 ? (
                <div className="p-5">
                  <StateMessage
                    title="No matching applications"
                    message="Try a different search term or status filter."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[42rem] divide-y divide-hr-border text-left text-sm">
                    <thead className="bg-hr-background">
                      <tr>
                        {["Candidate", "Vacancy", "Applied", "Status", ""].map(
                          (heading, index) => (
                            <th
                              key={heading || index}
                              className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-hr-muted"
                            >
                              {heading}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hr-border">
                      {visibleApplications.slice(0, 8).map((application) => (
                        <tr
                          className="transition hover:bg-hr-background/70"
                          key={application.id}
                        >
                          <td className="px-5 py-4">
                            <strong className="block font-semibold text-hr-text">
                              {application.candidate?.name || "N/A"}
                            </strong>
                            <span className="mt-0.5 block text-xs text-hr-muted">
                              {application.candidate?.email || "No email"}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-hr-text-soft">
                            {application.jobVacancy?.title || "N/A"}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-hr-muted-strong">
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
                              Details
                              <ChevronRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </HRCard>

            <div className="space-y-6">
              <HRCard>
                <HRCardHeader
                  title="Upcoming interviews"
                  description="Scheduled and rescheduled sessions."
                  icon={CalendarDays}
                  action={
                    <Link className={textLinkClassName} to="/hr/interviews">
                      Manage
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  }
                />
                {upcomingInterviews.length === 0 ? (
                  <div className="p-5">
                    <StateMessage
                      title="No upcoming interviews"
                      message="Scheduled interviews will appear here."
                    />
                  </div>
                ) : (
                  <div className="divide-y divide-hr-border">
                    {upcomingInterviews.map((interview) => (
                      <div className="px-5 py-4" key={interview.id}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-hr-text">
                              {interview.title || "Interview"}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-hr-muted">
                              {interview.application?.candidate?.name || "Candidate"}
                            </p>
                          </div>
                          <StatusBadge status={interview.status} />
                        </div>
                        <p className="mt-2 text-xs text-hr-muted-strong">
                          {interviewWindow(interview)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </HRCard>

              <HRCard>
                <HRCardHeader
                  title="Recent activity"
                  description="Latest HR notifications from the system."
                  icon={Activity}
                  action={
                    <Link className={textLinkClassName} to="/hr/notifications">
                      All
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  }
                />
                {activity.length === 0 ? (
                  <div className="p-5">
                    <StateMessage
                      title="No recent activity"
                      message="New recruitment notifications will appear here."
                    />
                  </div>
                ) : (
                  <div className="divide-y divide-hr-border">
                    {activity.map((notification) => (
                      <Link
                        className="block px-5 py-4 transition hover:bg-hr-background/70"
                        key={notification.id}
                        to={activityTarget(notification)}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="line-clamp-2 text-sm font-medium text-hr-text">
                            {notification.title}
                          </p>
                          <span className="shrink-0 text-[11px] text-hr-muted">
                            {relativeTime(notification.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-hr-muted">
                          {notification.message}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </HRCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default HRDashboard;
