import { getFrontendUrl } from "../config/app.js";
import { prisma } from "../config/database.js";
import {
  sendOfferNotification,
  sendOfferResponseConfirmation,
  sendOfferResponseHRNotification,
  sendOfferUpdate,
  sendOfferWithdrawal
} from "../services/emailService.js";
import {
  notifyHROfferResponse,
  notifyOfferAccepted,
  notifyOfferReceived,
  notifyOfferRejected,
  notifyOfferUpdated,
  notifyOfferWithdrawn
} from "../services/notificationService.js";

const OFFER_STATUSES = [
  "DRAFT",
  "SENT",
  "ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
  "EXPIRED"
];
const ELIGIBLE_APPLICATION_STATUSES = ["SHORTLISTED", "INTERVIEW", "SELECTED"];
const EMPLOYMENT_TYPES = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "TEMPORARY"
];

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const offerInclude = {
  application: {
    include: {
      candidate: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true
        }
      },
      jobVacancy: {
        include: {
          department: true
        }
      }
    }
  },
  jobVacancy: {
    include: {
      department: true
    }
  },
  createdBy: {
    select: {
      id: true,
      name: true,
      email: true
    }
  },
  statusEvents: {
    include: {
      changedBy: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  }
};

const clean = (value) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const requireText = (value, label) => {
  const text = clean(value);

  if (!text) {
    throw new ApiError(400, `${label} is required.`);
  }

  return text;
};

const parseDate = (value, label) => {
  if (!value) {
    throw new ApiError(400, `${label} is required.`);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, `${label} must be a valid date.`);
  }

  return date;
};

const parseSalary = (value) => {
  if (value === undefined || value === null || value === "") {
    throw new ApiError(400, "Salary is required.");
  }

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError(400, "Salary must be a positive number.");
  }

  if (amount > 9999999999.99) {
    throw new ApiError(400, "Salary is too large.");
  }

  return amount.toFixed(2);
};

const parseCurrency = (value) => {
  const currency = String(value ?? "NPR").trim().toUpperCase();

  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new ApiError(400, "Currency must be a three-letter code.");
  }

  return currency;
};

const parseOfferStatus = (value) => {
  const status = String(value || "DRAFT").trim().toUpperCase();

  if (!OFFER_STATUSES.includes(status)) {
    throw new ApiError(400, "Invalid offer status.");
  }

  return status;
};

const parseOptionalUrl = (value) => {
  const url = clean(value);

  if (!url) return null;

  try {
    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("Invalid protocol");
    }

    return url;
  } catch {
    throw new ApiError(
      400,
      "Offer letter URL must be a valid HTTP or HTTPS URL."
    );
  }
};

const parseOfferPayload = (body = {}, application = null) => {
  const employmentType = String(body.employmentType || "").toUpperCase();

  if (!EMPLOYMENT_TYPES.includes(employmentType)) {
    throw new ApiError(400, "Invalid employment type.");
  }

  const joiningDate = parseDate(body.joiningDate, "Joining date");
  const expiryDate = parseDate(body.expiryDate, "Expiry date");

  if (expiryDate.getTime() <= Date.now()) {
    throw new ApiError(400, "Expiry date must be in the future.");
  }

  if (joiningDate.getTime() < expiryDate.getTime()) {
    throw new ApiError(
      400,
      "Joining date must be on or after the expiry date."
    );
  }

  return {
    salary: parseSalary(body.salary),
    currency: parseCurrency(body.currency),
    employmentType,
    jobTitle: requireText(
      body.jobTitle || application?.jobVacancy?.title,
      "Job title"
    ),
    joiningDate,
    expiryDate,
    benefits: clean(body.benefits),
    offerLetterUrl: parseOptionalUrl(body.offerLetterUrl),
    internalNotes: clean(body.internalNotes)
  };
};

const recordStatusEvent = async ({
  offerId,
  fromStatus,
  toStatus,
  changedById,
  changedByRole,
  note
}) =>
  prisma.offerStatusEvent.create({
    data: {
      offerId,
      fromStatus: fromStatus || null,
      toStatus,
      changedById: changedById || null,
      changedByRole: changedByRole || "SYSTEM",
      note: clean(note)
    }
  });

export const expireDueOffers = async () => {
  const expired = await prisma.offer.findMany({
    where: {
      status: "SENT",
      expiryDate: { lt: new Date() }
    },
    select: { id: true, status: true }
  });

  if (!expired.length) return;

  const now = new Date();

  await prisma.offer.updateMany({
    where: {
      id: { in: expired.map((offer) => offer.id) },
      status: "SENT"
    },
    data: {
      status: "EXPIRED",
      expiredAt: now
    }
  });

  await prisma.offerStatusEvent.createMany({
    data: expired.map((offer) => ({
      offerId: offer.id,
      fromStatus: offer.status,
      toStatus: "EXPIRED",
      changedById: null,
      changedByRole: "SYSTEM",
      note: "Offer expired automatically."
    }))
  });
};

const getOfferOr404 = async (id) => {
  const offer = await prisma.offer.findUnique({
    where: { id },
    include: offerInclude
  });

  if (!offer) {
    throw new ApiError(404, "Offer not found.");
  }

  return offer;
};

const getCandidateOfferOr404 = async (id, candidateId) => {
  const offer = await prisma.offer.findFirst({
    where: {
      id,
      application: { candidateId }
    },
    include: offerInclude
  });

  if (!offer || offer.status === "DRAFT") {
    throw new ApiError(404, "Offer not found.");
  }

  return offer;
};

const serializeAdminOffer = (offer) => ({
  ...offer,
  salary: offer.salary === null ? null : Number(offer.salary)
});

const serializeCandidateOffer = (offer) => ({
  id: offer.id,
  status: offer.status,
  salary: Number(offer.salary),
  currency: offer.currency,
  employmentType: offer.employmentType,
  jobTitle: offer.jobTitle,
  joiningDate: offer.joiningDate,
  expiryDate: offer.expiryDate,
  benefits: offer.benefits,
  offerLetterUrl: offer.offerLetterUrl,
  candidateResponse: offer.candidateResponse,
  sentAt: offer.sentAt,
  respondedAt: offer.respondedAt,
  createdAt: offer.createdAt,
  updatedAt: offer.updatedAt,
  applicationId: offer.applicationId,
  candidateName: offer.application?.candidate?.name || "Candidate",
  job: {
    id: offer.jobVacancy?.id || offer.application?.jobVacancy?.id || null,
    title:
      offer.jobTitle ||
      offer.jobVacancy?.title ||
      offer.application?.jobVacancy?.title ||
      "",
    location:
      offer.jobVacancy?.location || offer.application?.jobVacancy?.location || "",
    employmentType:
      offer.employmentType ||
      offer.jobVacancy?.employmentType ||
      offer.application?.jobVacancy?.employmentType ||
      "",
    department:
      offer.jobVacancy?.department || offer.application?.jobVacancy?.department || null
  }
});

const dashboardUrlFor = (offer) =>
  `${getFrontendUrl()}/my-offers?offer=${encodeURIComponent(offer.id)}`;

const buildOfferEmailDetails = (offer, extra = {}) => ({
  candidateName: offer.application?.candidate?.name || "Candidate",
  candidateEmail: offer.application?.candidate?.email,
  jobTitle: offer.jobTitle,
  salary: Number(offer.salary),
  currency: offer.currency,
  employmentType: offer.employmentType,
  joiningDate: offer.joiningDate,
  expiryDate: offer.expiryDate,
  benefits: offer.benefits,
  offerLetterUrl: offer.offerLetterUrl,
  dashboardUrl: dashboardUrlFor(offer),
  ...extra
});

const route = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (error) {
    console.error("Offer controller error:", error);

    if (error instanceof ApiError) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "An active offer already exists for this application."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to process the offer request."
    });
  }
};

export const getOffers = route(async (req, res) => {
  await expireDueOffers();

  const status = clean(req.query.status);
  const search = clean(req.query.search);

  if (status && !OFFER_STATUSES.includes(status.toUpperCase())) {
    throw new ApiError(400, "Invalid offer status.");
  }

  const where = {};

  if (status) where.status = status.toUpperCase();

  if (search) {
    where.OR = [
      { jobTitle: { contains: search, mode: "insensitive" } },
      {
        application: {
          candidate: { name: { contains: search, mode: "insensitive" } }
        }
      },
      {
        application: {
          candidate: { email: { contains: search, mode: "insensitive" } }
        }
      },
      {
        application: {
          jobVacancy: { title: { contains: search, mode: "insensitive" } }
        }
      }
    ];
  }

  const offers = await prisma.offer.findMany({
    where,
    include: offerInclude,
    orderBy: { createdAt: "desc" }
  });

  const grouped = await prisma.offer.groupBy({
    by: ["status"],
    _count: { _all: true }
  });

  const stats = { total: 0 };
  OFFER_STATUSES.forEach((item) => {
    stats[item] = 0;
  });
  grouped.forEach((item) => {
    stats[item.status] = item._count._all;
    stats.total += item._count._all;
  });

  return res.status(200).json({
    success: true,
    count: offers.length,
    offers: offers.map(serializeAdminOffer),
    stats
  });
});

export const getOfferById = route(async (req, res) => {
  await expireDueOffers();

  const offer = await getOfferOr404(req.params.id);

  return res.status(200).json({
    success: true,
    offer: serializeAdminOffer(offer)
  });
});

export const createOffer = route(async (req, res) => {
  const applicationId = requireText(req.body?.applicationId, "Application");
  const status = parseOfferStatus(req.body?.status);

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      candidate: { select: { id: true, name: true, email: true } },
      jobVacancy: { include: { department: true } },
      offers: {
        where: {
          OR: [
            { status: { in: ["DRAFT", "ACCEPTED"] } },
            { status: "SENT", expiryDate: { gte: new Date() } }
          ]
        },
        select: { id: true },
        take: 1
      }
    }
  });

  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  if (!ELIGIBLE_APPLICATION_STATUSES.includes(application.status)) {
    throw new ApiError(
      409,
      "Offers can only be created for shortlisted, interviewed or selected applications."
    );
  }

  if (application.offers.length > 0) {
    throw new ApiError(
      409,
      "An active offer already exists for this application."
    );
  }

  const payload = parseOfferPayload(req.body, application);
  const now = new Date();
  const statusTimestamps = {};

  if (status === "SENT") {
    statusTimestamps.sentAt = now;
    statusTimestamps.sentCount = 1;
  }

  if (status === "ACCEPTED") {
    statusTimestamps.acceptedAt = now;
    statusTimestamps.respondedAt = now;
  }

  if (status === "REJECTED") {
    statusTimestamps.rejectedAt = now;
    statusTimestamps.respondedAt = now;
  }

  if (status === "WITHDRAWN") {
    statusTimestamps.withdrawnAt = now;
  }

  if (status === "EXPIRED") {
    statusTimestamps.expiredAt = now;
  }

  const offer = await prisma.offer.create({
    data: {
      ...payload,
      ...statusTimestamps,
      status,
      applicationId,
      jobVacancyId: application.jobVacancyId,
      createdById: req.user.id,
      statusEvents: {
        create: {
          fromStatus: null,
          toStatus: status,
          changedById: req.user.id,
          changedByRole: req.user.role || "HR_ADMIN",
          note: `Offer created as ${status}.`
        }
      }
    },
    include: offerInclude
  });

  const email =
    status === "SENT"
      ? await sendOfferNotification(
          buildOfferEmailDetails(offer, { message: clean(req.body?.message) })
        )
      : { sent: null, error: null };

  if (status === "SENT") {
    await notifyOfferReceived(offer);
  }

  return res.status(201).json({
    success: true,
    message:
      status === "SENT"
        ? "Offer created and sent successfully."
        : `Offer created as ${status}.`,
    offer: serializeAdminOffer(offer),
    emailSent: email.sent,
    emailError: email.error
  });
});

export const updateDraftOffer = route(async (req, res) => {
  await expireDueOffers();

  const offer = await getOfferOr404(req.params.id);

  if (offer.status !== "DRAFT") {
    throw new ApiError(409, "Only draft offers can be edited.");
  }

  const payload = parseOfferPayload(req.body, offer.application);

  const updated = await prisma.offer.update({
    where: { id: offer.id },
    data: payload,
    include: offerInclude
  });

  return res.status(200).json({
    success: true,
    message: "Offer updated successfully.",
    offer: serializeAdminOffer(updated)
  });
});

export const sendOffer = route(async (req, res) => {
  await expireDueOffers();

  const offer = await getOfferOr404(req.params.id);

  if (offer.status !== "DRAFT") {
    throw new ApiError(409, "Only draft offers can be sent.");
  }

  if (new Date(offer.expiryDate).getTime() <= Date.now()) {
    throw new ApiError(409, "Offer has expired and cannot be sent.");
  }

  const updated = await prisma.offer.updateMany({
    where: { id: offer.id, status: "DRAFT" },
    data: {
      status: "SENT",
      sentAt: new Date(),
      sentCount: { increment: 1 }
    }
  });

  if (!updated.count) {
    throw new ApiError(409, "Offer status changed. Please refresh and try again.");
  }

  await recordStatusEvent({
    offerId: offer.id,
    fromStatus: "DRAFT",
    toStatus: "SENT",
    changedById: req.user.id,
    changedByRole: req.user.role || "HR_ADMIN",
    note: clean(req.body?.message)
  });

  const fresh = await getOfferOr404(offer.id);
  const email = await sendOfferNotification(
    buildOfferEmailDetails(fresh, { message: clean(req.body?.message) })
  );
  await notifyOfferReceived(fresh);

  return res.status(200).json({
    success: true,
    message: "Offer sent successfully.",
    offer: serializeAdminOffer(fresh),
    emailSent: email.sent,
    emailError: email.error
  });
});

export const resendOffer = route(async (req, res) => {
  await expireDueOffers();

  const offer = await getOfferOr404(req.params.id);

  if (offer.status !== "SENT") {
    throw new ApiError(409, "Only sent offers can be resent.");
  }

  if (new Date(offer.expiryDate).getTime() <= Date.now()) {
    throw new ApiError(409, "Offer has expired and cannot be resent.");
  }

  await prisma.offer.update({
    where: { id: offer.id },
    data: { sentAt: new Date(), sentCount: { increment: 1 } }
  });

  await recordStatusEvent({
    offerId: offer.id,
    fromStatus: "SENT",
    toStatus: "SENT",
    changedById: req.user.id,
    changedByRole: req.user.role || "HR_ADMIN",
    note: "Offer resent."
  });

  const fresh = await getOfferOr404(offer.id);
  const email = await sendOfferNotification(
    buildOfferEmailDetails(fresh, {
      notificationType: "RESEND",
      message: clean(req.body?.message)
    })
  );
  await notifyOfferReceived(fresh);

  return res.status(200).json({
    success: true,
    message: "Offer reminder sent successfully.",
    offer: serializeAdminOffer(fresh),
    emailSent: email.sent,
    emailError: email.error
  });
});

export const reviseOffer = route(async (req, res) => {
  await expireDueOffers();

  const offer = await getOfferOr404(req.params.id);

  if (offer.status !== "SENT") {
    throw new ApiError(409, "Only sent offers can be revised.");
  }

  const payload = parseOfferPayload(req.body, offer.application);

  await prisma.offer.update({
    where: { id: offer.id },
    data: {
      ...payload,
      revisionCount: { increment: 1 }
    }
  });

  await recordStatusEvent({
    offerId: offer.id,
    fromStatus: "SENT",
    toStatus: "SENT",
    changedById: req.user.id,
    changedByRole: req.user.role || "HR_ADMIN",
    note: "Offer details revised."
  });

  const fresh = await getOfferOr404(offer.id);
  const email = await sendOfferUpdate(
    buildOfferEmailDetails(fresh, { message: clean(req.body?.message) })
  );
  await notifyOfferUpdated(fresh);

  return res.status(200).json({
    success: true,
    message: "Offer revised successfully.",
    offer: serializeAdminOffer(fresh),
    emailSent: email.sent,
    emailError: email.error
  });
});

export const withdrawOffer = route(async (req, res) => {
  await expireDueOffers();

  const offer = await getOfferOr404(req.params.id);

  if (!["DRAFT", "SENT"].includes(offer.status)) {
    throw new ApiError(409, "This offer can no longer be withdrawn.");
  }

  const fromStatus = offer.status;
  const updated = await prisma.offer.updateMany({
    where: { id: offer.id, status: { in: ["DRAFT", "SENT"] } },
    data: {
      status: "WITHDRAWN",
      withdrawnAt: new Date()
    }
  });

  if (!updated.count) {
    throw new ApiError(409, "Offer status changed. Please refresh and try again.");
  }

  await recordStatusEvent({
    offerId: offer.id,
    fromStatus,
    toStatus: "WITHDRAWN",
    changedById: req.user.id,
    changedByRole: req.user.role || "HR_ADMIN",
    note: clean(req.body?.reason)
  });

  const fresh = await getOfferOr404(offer.id);
  let email = { sent: false, error: null };

  if (fromStatus === "SENT") {
    email = await sendOfferWithdrawal(
      buildOfferEmailDetails(fresh, { reason: clean(req.body?.reason) })
    );
    await notifyOfferWithdrawn(fresh);
  }

  return res.status(200).json({
    success: true,
    message: "Offer withdrawn successfully.",
    offer: serializeAdminOffer(fresh),
    emailSent: email.sent,
    emailError: email.error
  });
});

export const getMyOffers = route(async (req, res) => {
  await expireDueOffers();

  const offers = await prisma.offer.findMany({
    where: {
      application: { candidateId: req.user.id },
      status: { not: "DRAFT" }
    },
    include: offerInclude,
    orderBy: { createdAt: "desc" }
  });

  return res.status(200).json({
    success: true,
    count: offers.length,
    offers: offers.map(serializeCandidateOffer)
  });
});

export const getMyOfferById = route(async (req, res) => {
  await expireDueOffers();

  const offer = await getCandidateOfferOr404(req.params.id, req.user.id);

  return res.status(200).json({
    success: true,
    offer: serializeCandidateOffer(offer)
  });
});

const respondToOfferInternal = async (req, res, forcedAction = null) => {
  await expireDueOffers();

  const offer = await getCandidateOfferOr404(req.params.id, req.user.id);

  if (offer.status !== "SENT") {
    throw new ApiError(409, "Offer is no longer awaiting a response.");
  }

  if (new Date(offer.expiryDate).getTime() <= Date.now()) {
    throw new ApiError(409, "Offer has expired and cannot be answered.");
  }

  const rawResponse = String(
    forcedAction || req.body?.response || req.body?.action || req.body?.status || ""
  )
    .trim()
    .toUpperCase();

  const isAccept = ["ACCEPT", "ACCEPTED"].includes(rawResponse);
  const isReject = ["REJECT", "REJECTED", "DECLINE", "DECLINED"].includes(
    rawResponse
  );

  if (!isAccept && !isReject) {
    throw new ApiError(400, "Response must be ACCEPT or REJECT.");
  }

  const nextStatus = isAccept ? "ACCEPTED" : "REJECTED";
  const reason = clean(req.body?.reason || req.body?.candidateResponse);
  const now = new Date();

  const updated = await prisma.offer.updateMany({
    where: {
      id: offer.id,
      status: "SENT",
      expiryDate: { gte: now }
    },
    data: {
      status: nextStatus,
      candidateResponse: reason,
      respondedAt: now,
      acceptedAt: isAccept ? now : null,
      rejectedAt: isReject ? now : null
    }
  });

  if (!updated.count) {
    throw new ApiError(409, "Offer has already been answered or has expired.");
  }

  await prisma.application.update({
    where: { id: offer.applicationId },
    data: { status: isAccept ? "SELECTED" : "REJECTED" }
  });

  await recordStatusEvent({
    offerId: offer.id,
    fromStatus: "SENT",
    toStatus: nextStatus,
    changedById: req.user.id,
    changedByRole: "CANDIDATE",
    note: reason
  });

  const fresh = await getCandidateOfferOr404(offer.id, req.user.id);
  const emailDetails = buildOfferEmailDetails(fresh, { reason });
  const candidateEmail = await sendOfferResponseConfirmation({
    ...emailDetails,
    status: nextStatus
  });
  const hrUsers = await prisma.user.findMany({
    where: { role: "HR_ADMIN" },
    select: { id: true, name: true, email: true }
  });
  const hrEmails = await Promise.all(
    hrUsers.map((hr) =>
      sendOfferResponseHRNotification({
        ...emailDetails,
        hrEmail: hr.email,
        hrName: hr.name,
        status: nextStatus,
        respondedAt: now
      })
    )
  );
  const emailResults = [candidateEmail, ...hrEmails];
  const failedEmail = emailResults.find((item) => !item.sent);

  if (isAccept) {
    await notifyOfferAccepted(fresh);
  } else {
    await notifyOfferRejected(fresh);
  }

  try {
    await notifyHROfferResponse(fresh, nextStatus, reason);
  } catch (error) {
    console.error("HR offer response notification error:", error.message);
  }

  return res.status(200).json({
    success: true,
    message: isAccept
      ? "Offer accepted successfully."
      : "Offer rejected successfully.",
    offer: serializeCandidateOffer(fresh),
    emailSent: emailResults.some((item) => item.sent),
    emailError: failedEmail?.error || null
  });
};

export const respondToOffer = route((req, res) =>
  respondToOfferInternal(req, res)
);

export const acceptOffer = route((req, res) =>
  respondToOfferInternal(req, res, "ACCEPT")
);

export const rejectOffer = route((req, res) =>
  respondToOfferInternal(req, res, "REJECT")
);
