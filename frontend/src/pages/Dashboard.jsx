import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ClipboardList,
  Clock3,
  FileCheck2,
  FileText,
  MapPin,
  Sparkles,
  TrendingUp
} from "lucide-react";

import api from "../utils/api";
import { useAuth } from "../utils/auth";
import { getResumeFileName, getSavedResumeUrl } from "../utils/resume";
import { formatDate, formatDateTime, getStatusLabel } from "../constants/hr";
import ResumeUpload from "../components/ResumeUpload";

const journeyStages = [
  { key: "SUBMITTED", label: "Submitted" },
  { key: "UNDER_REVIEW", label: "Under review" },
  { key: "SHORTLISTED", label: "Shortlisted" },
  { key: "INTERVIEW", label: "Interview" },
  { key: "SELECTED", label: "Offer" }
];

const statusTones = {
  SUBMITTED: "bg-[#E8F2EC] text-[#205C46]",
  UNDER_REVIEW: "bg-amber-50 text-[#D69B42]",
  SHORTLISTED: "bg-[#E8F2EC] text-[#347653]",
  INTERVIEW: "bg-[#E8F2EC] text-[#205C46]",
  SELECTED: "bg-emerald-50 text-[#258653]",
  REJECTED: "bg-red-50 text-[#D9534F]",
  WITHDRAWN: "bg-slate-100 text-[#829087]",
  SENT: "bg-[#E8F2EC] text-[#205C46]",
  ACCEPTED: "bg-emerald-50 text-[#258653]",
  EXPIRED: "bg-slate-100 text-[#829087]",
  SCHEDULED: "bg-[#E8F2EC] text-[#205C46]",
  RESCHEDULED: "bg-amber-50 text-[#D69B42]",
  COMPLETED: "bg-emerald-50 text-[#258653]",
  CANCELLED: "bg-red-50 text-[#D9534F]"
};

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

function StatCard({ label, value, hint, icon: Icon, tone }) {
  const iconStyles =
    tone === "green"
      ? "bg-[#E8F2EC] text-[#205C46]"
      : tone === "amber"
        ? "bg-amber-50 text-[#D69B42]"
        : "bg-[#F5F7F8] text-[#347653]";

  return (
    <article className="relative overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-sm">
      <span className="absolute inset-x-0 top-0 h-1 bg-[#205C46]" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#829087]">{label}</p>
          <strong className="mt-3 block text-3xl font-semibold tracking-tight text-[#233A30]">
            {value}
          </strong>
          <p className="mt-1 text-xs text-[#829087]">{hint}</p>
        </div>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconStyles}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

function SectionCard({ title, description, icon: Icon, action, children, className = "" }) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white shadow-sm ${className}`}
    >
      <header className="flex flex-col gap-3 border-b border-[#E5EAE7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F2EC] text-[#205C46]">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[#233A30]">{title}</h2>
            {description && <p className="mt-0.5 truncate text-xs text-[#829087]">{description}</p>}
          </div>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({
    applications: [],
    vacancies: [],
    interviews: [],
    offers: [],
    notifications: [],
    onboarding: null
  });
  const [loading, setLoading] = useState(true);
  const [partialError, setPartialError] = useState("");

  const loadDashboard = useCallback(async () => {
    const results = await Promise.allSettled([
      api.get("/applications/my"),
      api.get("/vacancies"),
      api.get("/candidate/interviews", { params: { filter: "upcoming" } }),
      api.get("/offers/my"),
      api.get("/notifications", { params: { page: 1, limit: 5 } }),
      api.get("/onboarding/me")
    ]);

    const getData = (result, key, fallback) =>
      result.status === "fulfilled" ? result.value.data?.[key] ?? fallback : fallback;

    setData({
      applications: getData(results[0], "applications", []),
      vacancies: getData(results[1], "vacancies", []),
      interviews: getData(results[2], "interviews", []),
      offers: getData(results[3], "offers", []),
      notifications: getData(results[4], "notifications", []),
      onboarding: getData(results[5], "onboarding", null)
    });
    setPartialError(
      results.some((result) => result.status === "rejected")
        ? "Some dashboard sections could not be loaded."
        : ""
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(loadDashboard, 0);
    const handleResumeChanged = () => loadDashboard();

    window.addEventListener("resume-changed", handleResumeChanged);

    return () => {
      window.clearTimeout(initialLoad);
      window.removeEventListener("resume-changed", handleResumeChanged);
    };
  }, [loadDashboard]);

  const stats = useMemo(() => {
    const applications = data.applications || [];
    const activeStatuses = new Set(["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW"]);
    const scheduledStatuses = new Set(["SCHEDULED", "RESCHEDULED"]);

    return {
      totalApplications: applications.length,
      activeApplications: applications.filter((item) => activeStatuses.has(item.status)).length,
      upcomingInterviews: (data.interviews || []).filter((item) =>
        scheduledStatuses.has(item.status)
      ).length,
      offers: (data.offers || []).length
    };
  }, [data]);

  const journey = useMemo(() => {
    const applications = data.applications || [];
    const rank = { SUBMITTED: 0, UNDER_REVIEW: 1, SHORTLISTED: 2, INTERVIEW: 3, SELECTED: 4 };

    return applications.reduce(
      (furthest, application) => Math.max(furthest, rank[application.status] ?? 0),
      0
    );
  }, [data.applications]);

  const recommendedJobs = useMemo(() => {
    const appliedIds = new Set(
      (data.applications || []).map(
        (application) => application.jobVacancyId || application.jobVacancy?.id
      )
    );

    return (data.vacancies || [])
      .filter((vacancy) => !appliedIds.has(vacancy.id))
      .slice()
      .sort((a, b) => {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
      })
      .slice(0, 3);
  }, [data.applications, data.vacancies]);

  const profileChecks = useMemo(() => {
    const resumeUrl = getSavedResumeUrl() || data.applications?.[0]?.resumeUrl || "";

    return [
      { label: "Full name", complete: Boolean(user?.name) },
      { label: "Email address", complete: Boolean(user?.email) },
      { label: "Phone number", complete: Boolean(user?.phone) },
      { label: "Resume uploaded", complete: Boolean(resumeUrl) }
    ];
  }, [data.applications, user]);

  const profilePercent = Math.round(
    (profileChecks.filter((check) => check.complete).length / profileChecks.length) * 100
  );
  const firstName = (user?.name || "Candidate").split(" ")[0];
  const resumeUrl = getSavedResumeUrl() || data.applications?.[0]?.resumeUrl || "";

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white p-6 shadow-sm sm:p-8">
        <span className="absolute right-0 top-0 h-36 w-36 rounded-full bg-[#E8F2EC] opacity-70 blur-2xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#347653]">
              Candidate portal
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#233A30] sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#829087]">
              Track your applications, prepare for upcoming interviews, and discover roles that
              match your next move.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-lg bg-[#205C46] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#173F31] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653] focus-visible:ring-offset-2"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Explore Jobs
              </Link>
              <Link
                to="/my-applications"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5EAE7] bg-white px-4 py-2.5 text-sm font-semibold text-[#51675C] transition hover:bg-[#F5F7F8] hover:text-[#205C46] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#347653]"
              >
                My Applications
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="w-full max-w-sm rounded-xl border border-[#E5EAE7] bg-[#F5F7F8] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#233A30]">Profile completion</p>
              <span className="text-sm font-semibold text-[#205C46]">{profilePercent}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E8F2EC]">
              <div
                className="h-full rounded-full bg-[#205C46] transition-[width] duration-300"
                style={{ width: `${profilePercent}%` }}
              />
            </div>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {profileChecks.map((check) => (
                <li key={check.label} className="flex items-center gap-2 text-xs text-[#51675C]">
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full ${
                      check.complete ? "bg-[#258653] text-white" : "bg-white text-[#829087] ring-1 ring-[#E5EAE7]"
                    }`}
                  >
                    {check.complete && <Check className="h-3 w-3" aria-hidden="true" />}
                  </span>
                  {check.label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {partialError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#D9534F]"
        >
          {partialError}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total applications"
          value={loading ? "—" : stats.totalApplications}
          hint="All submitted roles"
          icon={ClipboardList}
          tone="green"
        />
        <StatCard
          label="Active applications"
          value={loading ? "—" : stats.activeApplications}
          hint="Currently in progress"
          icon={TrendingUp}
          tone="secondary"
        />
        <StatCard
          label="Upcoming interviews"
          value={loading ? "—" : stats.upcomingInterviews}
          hint="Scheduled with your team"
          icon={CalendarDays}
          tone="amber"
        />
        <StatCard
          label="Offers received"
          value={loading ? "—" : stats.offers}
          hint="View and respond"
          icon={FileCheck2}
          tone="green"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard
          title="My Application Journey"
          description="Your furthest stage across all applications"
          icon={ClipboardList}
          className="xl:col-span-2"
          action={
            <Link
              to="/my-applications"
              className="text-xs font-semibold text-[#205C46] transition hover:text-[#173F31]"
            >
              View all
            </Link>
          }
        >
          <div className="px-5 py-5">
            {loading ? (
              <div className="h-12 animate-pulse rounded-lg bg-[#F5F7F8]" />
            ) : (data.applications || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5EAE7] bg-[#F5F7F8] px-4 py-8 text-center">
                <ClipboardList className="mx-auto h-6 w-6 text-[#829087]" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-[#233A30]">No applications yet</p>
                <p className="mt-1 text-xs text-[#829087]">
                  Browse open roles and submit your first application.
                </p>
                <Link
                  to="/jobs"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#205C46] hover:text-[#173F31]"
                >
                  Browse Jobs
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ol className="grid gap-4 sm:grid-cols-5">
                {journeyStages.map((stage, index) => {
                  const reached = index <= journey;
                  const current = index === journey;

                  return (
                    <li key={stage.key} className="relative flex flex-col items-center text-center">
                      {index < journeyStages.length - 1 && (
                        <span
                          className={`absolute left-1/2 top-4 h-0.5 w-full ${
                            index < journey ? "bg-[#205C46]" : "bg-[#E5EAE7]"
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                          reached
                            ? "bg-[#205C46] text-white"
                            : "border border-[#E5EAE7] bg-white text-[#829087]"
                        } ${current ? "ring-4 ring-[#E8F2EC]" : ""}`}
                      >
                        {reached ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
                      </span>
                      <span
                        className={`mt-2 text-xs font-medium ${
                          reached ? "text-[#233A30]" : "text-[#829087]"
                        }`}
                      >
                        {stage.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </SectionCard>

        <SectionCard
          title="Recent activity"
          description="Latest updates on your applications"
          icon={Bell}
          action={
            <Link
              to="/notifications"
              className="text-xs font-semibold text-[#205C46] transition hover:text-[#173F31]"
            >
              View all
            </Link>
          }
        >
          <div className="divide-y divide-[#E5EAE7]">
            {(data.notifications || []).length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-[#829087]">No recent activity.</p>
            ) : (
              data.notifications.slice(0, 4).map((notification) => (
                <article key={notification.id} className="flex gap-3 px-5 py-4">
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      notification.isRead ? "bg-[#F5F7F8] text-[#829087]" : "bg-[#E8F2EC] text-[#205C46]"
                    }`}
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#233A30]">{notification.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-[#829087]">
                      {notification.message}
                    </p>
                    <p className="mt-1 text-[11px] text-[#829087]">
                      {formatDateTime(notification.createdAt)}
                    </p>
                  </div>
                </article>
              ))
            )}
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard
          title="Recommended opportunities"
          description="Open roles you have not applied to"
          icon={BriefcaseBusiness}
          className="xl:col-span-2"
          action={
            <Link
              to="/jobs"
              className="text-xs font-semibold text-[#205C46] transition hover:text-[#173F31]"
            >
              Browse all
            </Link>
          }
        >
          <div className="grid gap-4 p-5 md:grid-cols-2">
            {loading ? (
              <div className="h-28 animate-pulse rounded-xl bg-[#F5F7F8] md:col-span-2" />
            ) : recommendedJobs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5EAE7] bg-[#F5F7F8] px-4 py-8 text-center md:col-span-2">
                <BriefcaseBusiness className="mx-auto h-6 w-6 text-[#829087]" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-[#233A30]">No new roles right now</p>
                <p className="mt-1 text-xs text-[#829087]">Check back soon for new opportunities.</p>
              </div>
            ) : (
              recommendedJobs.map((job) => (
                <Link
                  key={job.id}
                  to="/jobs"
                  className="group rounded-xl border border-[#E5EAE7] bg-white p-4 transition hover:border-[#B9D2C4] hover:bg-[#F5F7F8]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="truncate text-sm font-semibold text-[#233A30] group-hover:text-[#205C46]">
                      {job.title}
                    </h3>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#829087] transition group-hover:translate-x-0.5 group-hover:text-[#205C46]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#829087]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.location || "Location not specified"}
                    </span>
                    {job.department?.name && <span>{job.department.name}</span>}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#347653]">
                      {job.salaryRange || "Salary not specified"}
                    </span>
                    {job.deadline && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#829087]">
                        <Clock3 className="h-3 w-3" aria-hidden="true" />
                        Due {formatDate(job.deadline)}
                      </span>
                    )}
                  </div>
                </Link>
              ))
            )}
          </div>
        </SectionCard>

        <SectionCard
          title="Upcoming interviews"
          description="Your scheduled conversations"
          icon={CalendarDays}
          action={
            <Link
              to="/my-interviews"
              className="text-xs font-semibold text-[#205C46] transition hover:text-[#173F31]"
            >
              View all
            </Link>
          }
        >
          <div className="divide-y divide-[#E5EAE7]">
            {(data.interviews || []).length === 0 ? (
              <div className="px-5 py-8 text-center">
                <CalendarDays className="mx-auto h-6 w-6 text-[#829087]" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-[#233A30]">No interviews scheduled</p>
                <p className="mt-1 text-xs text-[#829087]">We will notify you when one is booked.</p>
              </div>
            ) : (
              data.interviews.slice(0, 3).map((interview) => (
                <article key={interview.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="truncate text-sm font-semibold text-[#233A30]">
                      {interview.title || interview.application?.jobVacancy?.title || "Interview"}
                    </p>
                    <StatusBadge status={interview.status} />
                  </div>
                  <p className="mt-1 truncate text-xs text-[#829087]">
                    {interview.application?.jobVacancy?.title || "Application"}
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#205C46]">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatDateTime(interview.startsAt)}
                  </p>
                </article>
              ))
            )}
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard
          title="Resume"
          description="Keep your latest resume ready for applications"
          icon={FileText}
          className="lg:col-span-2"
        >
          <div className="p-5">
            {resumeUrl && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAE7] bg-[#F5F7F8] px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-[#205C46]" aria-hidden="true" />
                  <span className="truncate text-sm font-medium text-[#233A30]">
                    {getResumeFileName(resumeUrl)}
                  </span>
                </div>
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-[#205C46] hover:text-[#173F31]"
                >
                  View resume
                </a>
              </div>
            )}
            <ResumeUpload />
          </div>
        </SectionCard>

        <SectionCard
          title="Onboarding"
          description="Your onboarding progress"
          icon={FileCheck2}
        >
          <div className="px-5 py-6">
            {!data.onboarding ? (
              <p className="text-sm text-[#829087]">
                Onboarding has not been initiated for your account yet.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#233A30]">Progress</span>
                  <span className="text-sm font-semibold text-[#205C46]">
                    {data.onboarding.progress?.percent ?? 0}%
                  </span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E8F2EC]">
                  <div
                    className="h-full rounded-full bg-[#205C46]"
                    style={{ width: `${data.onboarding.progress?.percent ?? 0}%` }}
                  />
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-[#F5F7F8] p-3">
                    <dt className="text-[#829087]">Documents</dt>
                    <dd className="mt-1 font-semibold text-[#233A30]">
                      {data.onboarding.progress?.documents?.verified ?? 0}/
                      {data.onboarding.progress?.documents?.total ?? 0}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-[#F5F7F8] p-3">
                    <dt className="text-[#829087]">Tasks</dt>
                    <dd className="mt-1 font-semibold text-[#233A30]">
                      {data.onboarding.progress?.tasks?.completed ?? 0}/
                      {data.onboarding.progress?.tasks?.total ?? 0}
                    </dd>
                  </div>
                </dl>
                <Link
                  to="/my-onboarding"
                  className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#205C46] hover:text-[#173F31]"
                >
                  Open onboarding
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

export default Dashboard;
