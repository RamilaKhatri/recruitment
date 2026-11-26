import { prisma } from "../config/database.js";
import { Prisma } from "../../generated/prisma/client.ts";
import { expireDueOffers } from "./offerController.js";

const APPLICATION_STATUSES = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
  "WITHDRAWN"
];

const VACANCY_STATUSES = ["DRAFT", "PUBLISHED", "CLOSED"];

const INTERVIEW_STATUSES = [
  "SCHEDULED",
  "RESCHEDULED",
  "COMPLETED",
  "CANCELLED"
];

const OFFER_STATUSES = [
  "DRAFT",
  "SENT",
  "ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
  "EXPIRED"
];

const ACTIVE_INTERVIEW_STATUSES = ["SCHEDULED", "RESCHEDULED"];

class AnalyticsError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const parseBoundary = (value, endOfDay, label) => {
  if (value === undefined || value === null || value === "") return null;

  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(String(value).trim());
  const normalized = isDateOnly
    ? `${String(value).trim()}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`
    : value;

  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    throw new AnalyticsError(400, `${label} must be a valid date.`);
  }

  return date;
};

const getPeriod = (query = {}) => {
  const from = parseBoundary(query.from, false, "From date");
  const to = parseBoundary(query.to, true, "To date");

  if (from && to && from > to) {
    throw new AnalyticsError(400, "From date must be before to date.");
  }

  return {
    from,
    to,
    response: {
      from: from ? from.toISOString() : null,
      to: to ? to.toISOString() : null
    }
  };
};

const dateWhere = (field, period) => {
  const value = {};

  if (period.from) value.gte = period.from;
  if (period.to) value.lte = period.to;

  return Object.keys(value).length ? { [field]: value } : {};
};

const rangeSql = (columnSql, period) => {
  const fromSql = period.from
    ? Prisma.sql`AND ${columnSql} >= ${period.from}`
    : Prisma.sql``;
  const toSql = period.to
    ? Prisma.sql`AND ${columnSql} <= ${period.to}`
    : Prisma.sql``;

  return Prisma.sql`${fromSql} ${toSql}`;
};

const statusSummary = (groups, statuses) => {
  const counts = {};

  statuses.forEach((status) => {
    counts[status] = 0;
  });

  groups.forEach((group) => {
    if (group.status in counts) {
      counts[group.status] = Number(group._count._all);
    }
  });

  return {
    counts,
    total: Object.values(counts).reduce((sum, value) => sum + value, 0)
  };
};

const monthKey = (date) => new Date(date).toISOString().slice(0, 7);

const nextMonthKey = (key) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);
};

const fillMonthly = (rows, period) => {
  const counts = new Map(
    rows.map((row) => [row.month, Number(row.count)])
  );

  const start = period.from ? monthKey(period.from) : rows[0]?.month;
  const end = period.to ? monthKey(period.to) : rows[rows.length - 1]?.month;

  if (!start || !end || start > end) {
    return rows.map((row) => ({ month: row.month, count: Number(row.count) }));
  }

  const result = [];
  let cursor = start;

  while (cursor <= end && result.length < 240) {
    result.push({ month: cursor, count: counts.get(cursor) || 0 });
    cursor = nextMonthKey(cursor);
  }

  return result;
};

const monthlyCounts = async (tableSql, columnSql, period) => {
  const rows = await prisma.$queryRaw(Prisma.sql`
    SELECT to_char(date_trunc('month', ${columnSql}), 'YYYY-MM') AS month,
           COUNT(*)::int AS "count"
    FROM ${tableSql}
    WHERE TRUE
    ${rangeSql(columnSql, period)}
    GROUP BY 1
    ORDER BY 1
  `);

  return fillMonthly(rows, period);
};

const departmentApplicationCounts = async (period) => {
  const fromSql = period.from
    ? Prisma.sql`AND a."submittedAt" >= ${period.from}`
    : Prisma.sql``;
  const toSql = period.to
    ? Prisma.sql`AND a."submittedAt" <= ${period.to}`
    : Prisma.sql``;

  const rows = await prisma.$queryRaw(Prisma.sql`
    SELECT d."id" AS "id",
           d."name" AS "name",
           COUNT(a."id")::int AS "count"
    FROM "Department" d
    LEFT JOIN "JobVacancy" j ON j."departmentId" = d."id"
    LEFT JOIN "Application" a ON a."jobVacancyId" = j."id"
      ${fromSql} ${toSql}
    GROUP BY d."id", d."name"
    ORDER BY "count" DESC, d."name" ASC
  `);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    count: Number(row.count)
  }));
};

const getApplicationAnalytics = async (period) => {
  const where = dateWhere("submittedAt", period);

  const [groups, monthly, byDepartment] = await Promise.all([
    prisma.application.groupBy({
      by: ["status"],
      where,
      _count: { _all: true }
    }),
    monthlyCounts(
      Prisma.sql`"Application"`,
      Prisma.sql`"Application"."submittedAt"`,
      period
    ),
    departmentApplicationCounts(period)
  ]);

  const summary = statusSummary(groups, APPLICATION_STATUSES);

  return {
    total: summary.total,
    statusCounts: summary.counts,
    monthly,
    byDepartment
  };
};

const getVacancyAnalytics = async (period) => {
  const where = dateWhere("createdAt", period);

  const [groups, monthly] = await Promise.all([
    prisma.jobVacancy.groupBy({
      by: ["status"],
      where,
      _count: { _all: true }
    }),
    monthlyCounts(
      Prisma.sql`"JobVacancy"`,
      Prisma.sql`"JobVacancy"."createdAt"`,
      period
    )
  ]);

  const summary = statusSummary(groups, VACANCY_STATUSES);

  return {
    total: summary.total,
    statusCounts: summary.counts,
    monthly
  };
};

const getInterviewAnalytics = async (period) => {
  const where = dateWhere("createdAt", period);

  const [groups, monthly, upcoming] = await Promise.all([
    prisma.interview.groupBy({
      by: ["status"],
      where,
      _count: { _all: true }
    }),
    monthlyCounts(
      Prisma.sql`"Interview"`,
      Prisma.sql`"Interview"."createdAt"`,
      period
    ),
    prisma.interview.count({
      where: {
        ...where,
        status: { in: ACTIVE_INTERVIEW_STATUSES },
        startsAt: { gte: new Date() }
      }
    })
  ]);

  const summary = statusSummary(groups, INTERVIEW_STATUSES);

  return {
    total: summary.total,
    statusCounts: summary.counts,
    stats: {
      completed: summary.counts.COMPLETED,
      upcoming,
      cancelled: summary.counts.CANCELLED
    },
    monthly
  };
};

const getOfferAnalytics = async (period) => {
  await expireDueOffers();

  const where = dateWhere("createdAt", period);

  const [groups, monthly] = await Promise.all([
    prisma.offer.groupBy({
      by: ["status"],
      where,
      _count: { _all: true }
    }),
    monthlyCounts(
      Prisma.sql`"Offer"`,
      Prisma.sql`"Offer"."createdAt"`,
      period
    )
  ]);

  const summary = statusSummary(groups, OFFER_STATUSES);
  const pending =
    summary.counts.DRAFT +
    summary.counts.SENT;

  return {
    total: summary.total,
    statusCounts: summary.counts,
    stats: {
      accepted: summary.counts.ACCEPTED,
      rejected: summary.counts.REJECTED,
      pending,
      draft: summary.counts.DRAFT,
      sent: summary.counts.SENT,
      withdrawn: summary.counts.WITHDRAWN,
      expired: summary.counts.EXPIRED
    },
    monthly
  };
};

const buildFunnel = (applicationCounts, offerCounts) => [
  {
    key: "SUBMITTED",
    label: "Submitted",
    count: applicationCounts.SUBMITTED || 0
  },
  {
    key: "UNDER_REVIEW",
    label: "Under Review",
    count: applicationCounts.UNDER_REVIEW || 0
  },
  {
    key: "SHORTLISTED",
    label: "Shortlisted",
    count: applicationCounts.SHORTLISTED || 0
  },
  {
    key: "INTERVIEW",
    label: "Interview",
    count: applicationCounts.INTERVIEW || 0
  },
  {
    key: "SELECTED",
    label: "Selected",
    count: applicationCounts.SELECTED || 0
  },
  {
    key: "REJECTED",
    label: "Rejected",
    count: applicationCounts.REJECTED || 0
  },
  {
    key: "OFFER_ACCEPTED",
    label: "Offer Accepted",
    count: offerCounts.ACCEPTED || 0
  }
];

const getAcceptedOfferCount = async (period) =>
  prisma.offer.count({
    where: {
      status: "ACCEPTED",
      ...dateWhere("createdAt", period)
    }
  });

const handleAnalytics = (handler) => async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");
    await handler(req, res);
  } catch (error) {
    if (error instanceof AnalyticsError) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }

    console.error("Analytics controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load analytics data."
    });
  }
};

export const getOverview = handleAnalytics(async (req, res) => {
  const period = getPeriod(req.query);

  const [
    applications,
    vacancies,
    interviews,
    offers,
    totalCandidates
  ] = await Promise.all([
    getApplicationAnalytics(period),
    getVacancyAnalytics(period),
    getInterviewAnalytics(period),
    getOfferAnalytics(period),
    prisma.user.count({
      where: {
        role: "CANDIDATE",
        ...dateWhere("createdAt", period)
      }
    })
  ]);

  return res.status(200).json({
    success: true,
    period: period.response,
    overview: {
      totalApplications: applications.total,
      totalVacancies: vacancies.total,
      publishedVacancies: vacancies.statusCounts.PUBLISHED,
      draftVacancies: vacancies.statusCounts.DRAFT,
      totalCandidates,
      shortlistedApplications: applications.statusCounts.SHORTLISTED,
      rejectedApplications: applications.statusCounts.REJECTED,
      selectedApplications: applications.statusCounts.SELECTED,
      totalInterviews: interviews.total,
      completedInterviews: interviews.statusCounts.COMPLETED,
      upcomingInterviews: interviews.stats.upcoming,
      totalOffers: offers.total,
      acceptedOffers: offers.statusCounts.ACCEPTED,
      rejectedOffers: offers.statusCounts.REJECTED,
      pendingOffers: offers.stats.pending
    },
    funnel: buildFunnel(applications.statusCounts, offers.statusCounts),
    applications,
    vacancies,
    interviews,
    offers
  });
});

export const getApplications = handleAnalytics(async (req, res) => {
  const period = getPeriod(req.query);
  const analytics = await getApplicationAnalytics(period);
  const acceptedOffers = await getAcceptedOfferCount(period);

  return res.status(200).json({
    success: true,
    period: period.response,
    ...analytics,
    funnel: buildFunnel(analytics.statusCounts, { ACCEPTED: acceptedOffers })
  });
});

export const getVacancies = handleAnalytics(async (req, res) => {
  const period = getPeriod(req.query);
  const analytics = await getVacancyAnalytics(period);

  return res.status(200).json({
    success: true,
    period: period.response,
    ...analytics
  });
});

export const getInterviews = handleAnalytics(async (req, res) => {
  const period = getPeriod(req.query);
  const analytics = await getInterviewAnalytics(period);

  return res.status(200).json({
    success: true,
    period: period.response,
    ...analytics
  });
});

export const getOffers = handleAnalytics(async (req, res) => {
  const period = getPeriod(req.query);
  const analytics = await getOfferAnalytics(period);

  return res.status(200).json({
    success: true,
    period: period.response,
    ...analytics
  });
});
