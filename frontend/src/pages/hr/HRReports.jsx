import { useCallback, useEffect, useMemo, useState } from "react";

import api, { getErrorMessage } from "../../utils/api";
import StateMessage from "../../components/hr/StateMessage";
import {
  APPLICATION_STATUSES,
  INTERVIEW_STATUSES,
  JOB_STATUSES,
  OFFER_STATUSES,
  formatDate,
  getStatusLabel
} from "../../constants/hr";

const cardClassName = "rounded-xl bg-white shadow-sm ring-1 ring-slate-200";
const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";
const primaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

const kpiStyles = {
  applications: "bg-violet-500",
  vacancies: "bg-indigo-500",
  candidates: "bg-sky-500",
  published: "bg-cyan-500",
  draft: "bg-slate-400",
  shortlisted: "bg-fuchsia-500",
  rejected: "bg-rose-500",
  selected: "bg-emerald-500",
  interviews: "bg-amber-500",
  completed: "bg-teal-500",
  upcoming: "bg-blue-500",
  offers: "bg-purple-500",
  accepted: "bg-green-500",
  pending: "bg-orange-500"
};

const funnelColors = [
  "bg-sky-500",
  "bg-indigo-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-rose-500",
  "bg-green-600"
];

const statusColors = {
  SUBMITTED: "bg-sky-500",
  UNDER_REVIEW: "bg-indigo-500",
  SHORTLISTED: "bg-violet-500",
  INTERVIEW: "bg-amber-500",
  SELECTED: "bg-emerald-500",
  REJECTED: "bg-rose-500",
  WITHDRAWN: "bg-slate-400",
  DRAFT: "bg-slate-400",
  PUBLISHED: "bg-sky-500",
  CLOSED: "bg-slate-500",
  SCHEDULED: "bg-blue-500",
  RESCHEDULED: "bg-amber-500",
  COMPLETED: "bg-emerald-500",
  CANCELLED: "bg-rose-500",
  SENT: "bg-indigo-500",
  ACCEPTED: "bg-green-600",
  EXPIRED: "bg-orange-500"
};

const formatMonth = (month) => {
  const [year, monthNumber] = String(month).split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1, 1));

  return date.toLocaleDateString(undefined, {
    month: "short",
    year: "2-digit",
    timeZone: "UTC"
  });
};

function KpiCard({ label, value, colorClassName }) {
  return (
    <div className={`${cardClassName} relative overflow-hidden p-4`}>
      <span className={`absolute inset-x-0 top-0 h-1 ${colorClassName}`} />
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value ?? 0}</p>
    </div>
  );
}

function BarRow({ label, value, max, colorClassName, suffix }) {
  const percentage = max > 0 ? Math.round((value / max) * 100) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-semibold text-slate-900">
          {value}
          {suffix ? ` ${suffix}` : ""}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${colorClassName}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function StatusBreakdown({ statuses, counts = {}, emptyMessage }) {
  const max = Math.max(1, ...statuses.map((status) => Number(counts[status] || 0)));
  const hasData = statuses.some((status) => Number(counts[status] || 0) > 0);

  if (!hasData) {
    return (
      <StateMessage
        variant="empty"
        title="No records in this period"
        message={emptyMessage}
      />
    );
  }

  return (
    <div className="space-y-4">
      {statuses.map((status) => (
        <BarRow
          key={status}
          label={getStatusLabel(status)}
          value={Number(counts[status] || 0)}
          max={max}
          colorClassName={statusColors[status] || "bg-indigo-500"}
        />
      ))}
    </div>
  );
}

function MonthlyTrendChart({ applications = [], offers = [] }) {
  const months = useMemo(() => {
    const values = new Set([
      ...applications.map((item) => item.month),
      ...offers.map((item) => item.month)
    ]);

    return [...values].sort();
  }, [applications, offers]);

  const applicationMap = useMemo(
    () => new Map(applications.map((item) => [item.month, Number(item.count)])),
    [applications]
  );
  const offerMap = useMemo(
    () => new Map(offers.map((item) => [item.month, Number(item.count)])),
    [offers]
  );
  const max = Math.max(
    1,
    ...months.map((month) =>
      Math.max(applicationMap.get(month) || 0, offerMap.get(month) || 0)
    )
  );

  if (months.length === 0) {
    return (
      <StateMessage
        variant="empty"
        title="No monthly records"
        message="No applications or offers were created in the selected period."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex h-64 items-end gap-2 overflow-x-auto px-1 pb-2 sm:gap-4">
        {months.map((month) => {
          const applicationCount = applicationMap.get(month) || 0;
          const offerCount = offerMap.get(month) || 0;

          return (
            <div
              key={month}
              className="flex min-w-16 flex-1 flex-col items-center gap-2"
            >
              <div className="flex h-44 w-full items-end justify-center gap-1.5">
                <div
                  className="w-4 rounded-t bg-indigo-500 sm:w-6"
                  style={{ height: `${(applicationCount / max) * 100}%` }}
                  title={`${formatMonth(month)} applications: ${applicationCount}`}
                />
                <div
                  className="w-4 rounded-t bg-emerald-500 sm:w-6"
                  style={{ height: `${(offerCount / max) * 100}%` }}
                  title={`${formatMonth(month)} offers: ${offerCount}`}
                />
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                {formatMonth(month)}
              </span>
              <span className="text-xs font-semibold text-slate-700">
                {applicationCount} / {offerCount}
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded bg-indigo-500" />
          Applications
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded bg-emerald-500" />
          Offers
        </span>
      </div>
    </div>
  );
}

function HRReports() {
  const [filters, setFilters] = useState({ from: "", to: "" });
  const [appliedFilters, setAppliedFilters] = useState({ from: "", to: "" });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async (range) => {
    setLoading(true);
    setError("");

    const params = new URLSearchParams();

    if (range.from) params.set("from", range.from);
    if (range.to) params.set("to", range.to);

    const query = params.toString() ? `?${params.toString()}` : "";

    try {
      const response = await api.get(`/admin/analytics/overview${query}`);
      setData(response.data);
    } catch (requestError) {
      setData(null);
      setError(getErrorMessage(requestError, "Unable to load reports."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) loadReports(appliedFilters);
    });

    return () => {
      cancelled = true;
    };
  }, [appliedFilters, loadReports]);

  const handleFilterChange = (event) => {
    setFilters((current) => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  };

  const handleApplyFilters = (event) => {
    event.preventDefault();

    if (filters.from && filters.to && filters.from > filters.to) {
      setError("From date must be before to date.");
      return;
    }

    setAppliedFilters({ ...filters });
  };

  const handleResetFilters = () => {
    const emptyFilters = { from: "", to: "" };
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
  };

  const overview = data?.overview || {};
  const funnel = data?.funnel || [];
  const departments = data?.applications?.byDepartment || [];
  const maxDepartmentCount = Math.max(
    1,
    ...departments.map((department) => Number(department.count || 0))
  );
  const maxFunnelCount = Math.max(
    1,
    ...funnel.map((stage) => Number(stage.count || 0))
  );

  const kpis = [
    { label: "Total applications", value: overview.totalApplications, color: kpiStyles.applications },
    { label: "Total vacancies", value: overview.totalVacancies, color: kpiStyles.vacancies },
    { label: "Published vacancies", value: overview.publishedVacancies, color: kpiStyles.published },
    { label: "Draft vacancies", value: overview.draftVacancies, color: kpiStyles.draft },
    { label: "Total candidates", value: overview.totalCandidates, color: kpiStyles.candidates },
    { label: "Shortlisted", value: overview.shortlistedApplications, color: kpiStyles.shortlisted },
    { label: "Rejected applications", value: overview.rejectedApplications, color: kpiStyles.rejected },
    { label: "Selected", value: overview.selectedApplications, color: kpiStyles.selected },
    { label: "Total interviews", value: overview.totalInterviews, color: kpiStyles.interviews },
    { label: "Completed interviews", value: overview.completedInterviews, color: kpiStyles.completed },
    { label: "Upcoming interviews", value: overview.upcomingInterviews, color: kpiStyles.upcoming },
    { label: "Total offers", value: overview.totalOffers, color: kpiStyles.offers },
    { label: "Accepted offers", value: overview.acceptedOffers, color: kpiStyles.accepted },
    { label: "Rejected offers", value: overview.rejectedOffers, color: kpiStyles.rejected },
    { label: "Pending offers", value: overview.pendingOffers, color: kpiStyles.pending }
  ];

  const periodLabel =
    data?.period?.from || data?.period?.to
      ? `${data.period.from ? formatDate(data.period.from) : "Start"} – ${
          data.period.to ? formatDate(data.period.to) : "End"
        }`
      : "All dates";

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Recruitment Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live statistics calculated from recruitment records. Period: {periodLabel}
          </p>
        </div>
        <button
          type="button"
          className={secondaryButtonClassName}
          onClick={() => loadReports(appliedFilters)}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      <form
        className={`${cardClassName} flex flex-col gap-4 p-4 sm:flex-row sm:items-end`}
        onSubmit={handleApplyFilters}
      >
        <label className="block flex-1">
          <span className="text-sm font-medium text-slate-700">From date</span>
          <input
            className={`${inputClassName} mt-1.5`}
            type="date"
            name="from"
            value={filters.from}
            onChange={handleFilterChange}
          />
        </label>
        <label className="block flex-1">
          <span className="text-sm font-medium text-slate-700">To date</span>
          <input
            className={`${inputClassName} mt-1.5`}
            type="date"
            name="to"
            value={filters.to}
            onChange={handleFilterChange}
          />
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button className={primaryButtonClassName} type="submit" disabled={loading}>
            Apply filters
          </button>
          <button
            className={secondaryButtonClassName}
            type="button"
            onClick={handleResetFilters}
            disabled={loading}
          >
            Reset
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 ring-1 ring-rose-200"
        >
          {error}
        </div>
      )}

      {loading && !data ? (
        <StateMessage
          variant="loading"
          title="Loading reports"
          message="Calculating recruitment statistics..."
        />
      ) : error && !data ? (
        <StateMessage
          variant="error"
          title="Reports unavailable"
          message={error}
          action={
            <button
              type="button"
              className={secondaryButtonClassName}
              onClick={() => loadReports(appliedFilters)}
            >
              Try again
            </button>
          }
        />
      ) : data ? (
        <div className="space-y-6">
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {kpis.map((kpi) => (
              <KpiCard
                key={kpi.label}
                label={kpi.label}
                value={kpi.value}
                colorClassName={kpi.color}
              />
            ))}
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className={`${cardClassName} p-5`}>
              <h2 className="text-lg font-semibold text-slate-900">
                Recruitment funnel
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Current application and offer status counts in the selected period.
              </p>
              <div className="mt-5 space-y-4">
                {!funnel.some((stage) => Number(stage.count || 0) > 0) ? (
                  <StateMessage
                    variant="empty"
                    title="No funnel records"
                    message="No recruitment activity was found in this period."
                  />
                ) : (
                  funnel.map((stage, index) => (
                    <BarRow
                      key={stage.key}
                      label={stage.label}
                      value={Number(stage.count || 0)}
                      max={maxFunnelCount}
                      colorClassName={funnelColors[index] || "bg-indigo-500"}
                    />
                  ))
                )}
              </div>
            </div>

            <div className={`${cardClassName} p-5`}>
              <h2 className="text-lg font-semibold text-slate-900">
                Applications by department
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Based on the department of each application&apos;s vacancy.
              </p>
              <div className="mt-5 space-y-4">
                {departments.length === 0 ? (
                  <StateMessage
                    variant="empty"
                    title="No departments"
                    message="Add departments and applications to see this chart."
                  />
                ) : (
                  departments.map((department) => (
                    <BarRow
                      key={department.id}
                      label={department.name}
                      value={Number(department.count || 0)}
                      max={maxDepartmentCount}
                      colorClassName="bg-indigo-500"
                    />
                  ))
                )}
              </div>
            </div>
          </section>

          <section className={`${cardClassName} p-5`}>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Monthly application trends
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Applications use submittedAt; offers use createdAt.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Applications / Offers
              </span>
            </div>
            <div className="mt-5">
              <MonthlyTrendChart
                applications={data.applications?.monthly}
                offers={data.offers?.monthly}
              />
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className={`${cardClassName} space-y-5 p-5`}>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Interview statistics
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {data.interviews?.stats?.completed || 0} completed ·{" "}
                  {data.interviews?.stats?.upcoming || 0} upcoming ·{" "}
                  {data.interviews?.stats?.cancelled || 0} cancelled
                </p>
              </div>
              <StatusBreakdown
                statuses={INTERVIEW_STATUSES}
                counts={data.interviews?.statusCounts}
                emptyMessage="No interviews were scheduled in this period."
              />
            </div>

            <div className={`${cardClassName} space-y-5 p-5`}>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Offer statistics
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {data.offers?.stats?.accepted || 0} accepted ·{" "}
                  {data.offers?.stats?.rejected || 0} rejected ·{" "}
                  {data.offers?.stats?.pending || 0} pending
                </p>
              </div>
              <StatusBreakdown
                statuses={OFFER_STATUSES}
                counts={data.offers?.statusCounts}
                emptyMessage="No offers were created in this period."
              />
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className={`${cardClassName} p-5`}>
              <h2 className="text-lg font-semibold text-slate-900">
                Application status breakdown
              </h2>
              <div className="mt-5">
                <StatusBreakdown
                  statuses={APPLICATION_STATUSES}
                  counts={data.applications?.statusCounts}
                  emptyMessage="No applications were submitted in this period."
                />
              </div>
            </div>

            <div className={`${cardClassName} p-5`}>
              <h2 className="text-lg font-semibold text-slate-900">
                Vacancy status breakdown
              </h2>
              <div className="mt-5">
                <StatusBreakdown
                  statuses={JOB_STATUSES}
                  counts={data.vacancies?.statusCounts}
                  emptyMessage="No vacancies were created in this period."
                />
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export default HRReports;
