import { prisma } from "../config/database.js";
import {
  sendOnboardingCompleted,
  sendOnboardingDocumentReview,
  sendOnboardingHRNotification,
  sendOnboardingInitiated
} from "../services/emailService.js";
import {
  notifyHRDocumentSubmitted,
  notifyHROnboardingCompleted,
  notifyHROnboardingInitiated,
  notifyHROnboardingTaskCompleted,
  notifyOnboardingCompleted,
  notifyOnboardingDocumentReviewed,
  notifyOnboardingInitiated,
  notifyOnboardingStatus,
  notifyOnboardingTaskUpdated
} from "../services/notificationService.js";
import {
  ApiError,
  DEFAULT_DOCUMENTS,
  DEFAULT_TASKS,
  DOCUMENT_STATUSES,
  ONBOARDING_STATUSES,
  TASK_STATUSES,
  buildEmailDetails,
  clean,
  eligibleOfferSelect,
  generateEmployeeCode,
  getOnboardingOr404,
  getSignedDocumentUrl,
  isDocumentUploadable,
  onboardingInclude,
  parseDate,
  parseEnum,
  serializeCandidate,
  serializeDocument,
  serializeOnboarding,
  validateDocumentFile
} from "../services/onboardingService.js";

const route = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (error) {
    console.error("Onboarding controller error:", error);

    if (error instanceof ApiError) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "An employee or onboarding record already exists."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to process the onboarding request."
    });
  }
};

const emailResults = (results) => {
  const failed = results.find((item) => !item.sent);

  return {
    emailSent: results.some((item) => item.sent),
    emailError: failed?.error || null
  };
};

const hrRecipients = async () =>
  prisma.user.findMany({
    where: { role: "HR_ADMIN" },
    select: { id: true, name: true, email: true }
  });

const updateOnboardingStage = async (tx, onboardingId) => {
  const onboarding = await tx.onboarding.findUnique({
    where: { id: onboardingId },
    include: {
      documents: true,
      tasks: true
    }
  });

  if (!onboarding || onboarding.status === "COMPLETED") return onboarding;

  const allDocumentsVerified =
    onboarding.documents.length > 0 &&
    onboarding.documents.every((document) => document.status === "VERIFIED");
  const allTasksCompleted =
    onboarding.tasks.length > 0 &&
    onboarding.tasks.every((task) => task.status === "COMPLETED");

  const nextStatus = allDocumentsVerified && allTasksCompleted
    ? "IN_PROGRESS"
    : allDocumentsVerified
      ? "IN_PROGRESS"
      : onboarding.documents.some(
          (document) => document.status === "SUBMITTED"
        )
        ? "DOCUMENTS_PENDING"
        : onboarding.status;

  if (nextStatus === onboarding.status) return onboarding;

  return tx.onboarding.update({
    where: { id: onboardingId },
    data: { status: nextStatus }
  });
};

const serializeOfferCandidate = (offer) => ({
  offerId: offer.id,
  applicationId: offer.applicationId,
  offerStatus: offer.status,
  acceptedAt: offer.acceptedAt,
  sentAt: offer.sentAt,
  expiryDate: offer.expiryDate,
  joiningDate: offer.joiningDate,
  jobTitle: offer.jobTitle || offer.application?.jobVacancy?.title,
  candidate: offer.application?.candidate,
  department: offer.application?.jobVacancy?.department || null,
  jobVacancy: offer.application?.jobVacancy || null
});

export const getEligibleCandidates = route(async (req, res) => {
  const search = clean(req.query.search);
  const searchWhere = {};

  if (search) {
    searchWhere.OR = [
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
          jobVacancy: {
            department: { name: { contains: search, mode: "insensitive" } }
          }
        }
      }
    ];
  }

  const [offers, awaitingOffers] = await Promise.all([
    prisma.offer.findMany({
      where: {
        status: "ACCEPTED",
        application: { employees: { none: {} } },
        ...searchWhere
      },
      select: eligibleOfferSelect,
      orderBy: { acceptedAt: "desc" }
    }),
    prisma.offer.findMany({
      where: {
        status: "SENT",
        expiryDate: { gte: new Date() },
        application: { employees: { none: {} } },
        ...searchWhere
      },
      select: eligibleOfferSelect,
      orderBy: { sentAt: "desc" }
    })
  ]);

  const candidates = offers.map(serializeOfferCandidate);
  const awaitingAcceptance = awaitingOffers.map(serializeOfferCandidate);

  return res.status(200).json({
    success: true,
    count: candidates.length,
    candidates,
    awaitingAcceptance,
    awaitingCount: awaitingAcceptance.length
  });
});

export const getOnboardings = route(async (req, res) => {
  const status = clean(req.query.status);
  const search = clean(req.query.search);

  if (status && !ONBOARDING_STATUSES.includes(status.toUpperCase())) {
    throw new ApiError(400, "Invalid onboarding status.");
  }

  const where = {};

  if (status) where.status = status.toUpperCase();

  if (search) {
    where.OR = [
      { employee: { employeeCode: { contains: search, mode: "insensitive" } } },
      { employee: { jobTitle: { contains: search, mode: "insensitive" } } },
      {
        employee: {
          application: {
            candidate: { name: { contains: search, mode: "insensitive" } }
          }
        }
      },
      {
        employee: {
          application: {
            candidate: { email: { contains: search, mode: "insensitive" } }
          }
        }
      }
    ];
  }

  const [onboardings, grouped] = await Promise.all([
    prisma.onboarding.findMany({
      where,
      include: onboardingInclude,
      orderBy: { createdAt: "desc" }
    }),
    prisma.onboarding.groupBy({
      by: ["status"],
      _count: { _all: true }
    })
  ]);

  const stats = { total: 0 };

  ONBOARDING_STATUSES.forEach((item) => {
    stats[item] = 0;
  });
  grouped.forEach((item) => {
    stats[item.status] = item._count._all;
    stats.total += item._count._all;
  });

  return res.status(200).json({
    success: true,
    count: onboardings.length,
    onboardings: onboardings.map(serializeOnboarding),
    stats
  });
});

export const getOnboardingById = route(async (req, res) => {
  const onboarding = await getOnboardingOr404(req.params.id);

  return res.status(200).json({
    success: true,
    onboarding: serializeOnboarding(onboarding)
  });
});

export const initiateOnboarding = route(async (req, res) => {
  const offerId = clean(req.body?.offerId);
  const applicationId = clean(req.body?.applicationId);

  if (!offerId && !applicationId) {
    throw new ApiError(400, "Offer or application is required.");
  }

  const offer = offerId
    ? await prisma.offer.findUnique({
        where: { id: offerId },
        select: eligibleOfferSelect
      })
    : await prisma.offer.findFirst({
        where: {
          applicationId,
          status: "ACCEPTED"
        },
        select: eligibleOfferSelect,
        orderBy: { acceptedAt: "desc" }
      });

  if (!offer || offer.status !== "ACCEPTED") {
    throw new ApiError(
      409,
      "Only candidates with an accepted offer can be onboarded."
    );
  }

  const existing = await prisma.employee.findFirst({
    where: {
      OR: [
        { applicationId: offer.applicationId },
        { userId: offer.application.candidateId }
      ]
    },
    select: { id: true }
  });

  if (existing) {
    throw new ApiError(409, "This candidate already has an employee record.");
  }

  const onboarding = await prisma.$transaction(async (tx) => {
    const employee = await tx.employee.create({
      data: {
        userId: offer.application.candidateId,
        applicationId: offer.applicationId,
        employeeCode: await generateEmployeeCode(tx),
        jobTitle:
          offer.jobTitle || offer.application?.jobVacancy?.title || "Employee",
        departmentId: offer.application?.jobVacancy?.departmentId,
        joiningDate: offer.joiningDate,
        employmentStatus: "PENDING_ONBOARDING"
      }
    });

    return tx.onboarding.create({
      data: {
        employeeId: employee.id,
        status: "INITIATED",
        startedAt: new Date(),
        documents: {
          create: DEFAULT_DOCUMENTS.map((name) => ({ name }))
        },
        tasks: {
          create: DEFAULT_TASKS.map((task) => ({
            title: task.title,
            description: task.description
          }))
        }
      },
      include: onboardingInclude
    });
  }, {
    maxWait: 10000,
    timeout: 20000
  });

  const details = buildEmailDetails(onboarding);
  const candidateEmail = await sendOnboardingInitiated(details);
  const recipients = await hrRecipients();
  const hrEmails = await Promise.all(
    recipients.map((hr) =>
      sendOnboardingHRNotification({
        ...details,
        hrEmail: hr.email,
        hrName: hr.name
      })
    )
  );
  const notification = await notifyOnboardingInitiated(onboarding);

  try {
    await notifyHROnboardingInitiated(onboarding);
  } catch (error) {
    console.error("HR onboarding notification error:", error.message);
  }

  return res.status(201).json({
    success: true,
    message: "Employee onboarding initiated successfully.",
    onboarding: serializeOnboarding(onboarding),
    notificationSent: Boolean(notification),
    ...emailResults([candidateEmail, ...hrEmails])
  });
});

export const updateOnboardingStatus = route(async (req, res) => {
  const onboarding = await getOnboardingOr404(req.params.id);
  const status = parseEnum(
    req.body?.status,
    ONBOARDING_STATUSES,
    "Onboarding status"
  );

  if (status === "COMPLETED") {
    return completeOnboardingInternal(req, res, onboarding);
  }

  const updated = await prisma.onboarding.update({
    where: { id: onboarding.id },
    data: { status },
    include: onboardingInclude
  });
  const notification = await notifyOnboardingStatus(updated, status);

  return res.status(200).json({
    success: true,
    message: "Onboarding status updated successfully.",
    onboarding: serializeOnboarding(updated),
    notificationSent: Boolean(notification)
  });
});

export const updateJoiningDate = route(async (req, res) => {
  const onboarding = await getOnboardingOr404(req.params.id);
  const joiningDate = parseDate(req.body?.joiningDate, "Joining date");

  await prisma.employee.update({
    where: { id: onboarding.employeeId },
    data: { joiningDate }
  });

  const updated = await getOnboardingOr404(onboarding.id);

  return res.status(200).json({
    success: true,
    message: "Joining date updated successfully.",
    onboarding: serializeOnboarding(updated)
  });
});

export const verifyDocument = route(async (req, res) => {
  const status = parseEnum(
    req.body?.status,
    ["VERIFIED", "REJECTED"],
    "Document status"
  );
  const remarks = clean(req.body?.remarks);

  if (status === "REJECTED" && !remarks) {
    throw new ApiError(400, "A reason is required when rejecting a document.");
  }

  const document = await prisma.onboardingDocument.findUnique({
    where: { id: req.params.documentId },
    include: {
      onboarding: {
        include: {
          employee: onboardingInclude.employee
        }
      }
    }
  });

  if (!document) {
    throw new ApiError(404, "Onboarding document not found.");
  }

  if (status === "VERIFIED" && !document.url && !document.fileKey) {
    throw new ApiError(400, "Upload a document before verifying it.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.onboardingDocument.update({
      where: { id: document.id },
      data: {
        status,
        remarks,
        verifiedAt: status === "VERIFIED" ? new Date() : null
      }
    });
    await updateOnboardingStage(tx, document.onboardingId);
  }, {
    maxWait: 10000,
    timeout: 20000
  });

  const updated = await prisma.onboardingDocument.findUnique({
    where: { id: document.id }
  });
  const onboarding = await getOnboardingOr404(document.onboardingId);
  const details = buildEmailDetails(onboarding, {
    documentName: document.name,
    status,
    remarks
  });
  const candidateEmail = await sendOnboardingDocumentReview(details);
  const notification = await notifyOnboardingDocumentReviewed(
    onboarding,
    { ...document, ...updated },
    status
  );

  return res.status(200).json({
    success: true,
    message:
      status === "VERIFIED"
        ? "Document verified successfully."
        : "Document rejected successfully.",
    document: serializeDocument(updated),
    onboarding: serializeOnboarding(onboarding),
    notificationSent: Boolean(notification),
    ...emailResults([candidateEmail])
  });
});

export const addTask = route(async (req, res) => {
  const onboarding = await getOnboardingOr404(req.params.id);
  const title = clean(req.body?.title);

  if (!title) throw new ApiError(400, "Task title is required.");

  const dueDate = parseDate(req.body?.dueDate, "Due date", {
    required: false
  });

  await prisma.$transaction(async (tx) => {
    await tx.onboardingTask.create({
      data: {
        onboardingId: onboarding.id,
        title,
        description: clean(req.body?.description),
        dueDate,
        status: "PENDING"
      }
    });
    await tx.onboarding.updateMany({
      where: {
        id: onboarding.id,
        status: { in: ["INITIATED", "DOCUMENTS_PENDING"] }
      },
      data: { status: "IN_PROGRESS" }
    });
  }, {
    maxWait: 10000,
    timeout: 20000
  });

  const updated = await getOnboardingOr404(onboarding.id);

  return res.status(201).json({
    success: true,
    message: "Onboarding task added successfully.",
    onboarding: serializeOnboarding(updated)
  });
});

export const updateTask = route(async (req, res) => {
  const task = await prisma.onboardingTask.findUnique({
    where: { id: req.params.taskId },
    include: { onboarding: { include: { employee: onboardingInclude.employee } } }
  });

  if (!task) throw new ApiError(404, "Onboarding task not found.");

  const status = req.body?.status
    ? parseEnum(req.body.status, TASK_STATUSES, "Task status")
    : task.status;
  const title = req.body?.title ? clean(req.body.title) : task.title;
  const description = Object.prototype.hasOwnProperty.call(
    req.body || {},
    "description"
  )
    ? clean(req.body.description)
    : task.description;
  const dueDate = Object.prototype.hasOwnProperty.call(req.body || {}, "dueDate")
    ? parseDate(req.body.dueDate, "Due date", { required: false })
    : task.dueDate;

  if (!title) throw new ApiError(400, "Task title is required.");

  await prisma.$transaction(async (tx) => {
    await tx.onboardingTask.update({
      where: { id: task.id },
      data: {
        title,
        description,
        dueDate,
        status,
        completedAt: status === "COMPLETED" ? new Date() : null
      }
    });
    await tx.onboarding.updateMany({
      where: {
        id: task.onboardingId,
        status: { in: ["INITIATED", "DOCUMENTS_PENDING"] }
      },
      data: { status: "IN_PROGRESS" }
    });
  }, {
    maxWait: 10000,
    timeout: 20000
  });

  const updatedTask = await prisma.onboardingTask.findUnique({
    where: { id: task.id }
  });
  const onboarding = await getOnboardingOr404(task.onboardingId);
  const notification = await notifyOnboardingTaskUpdated(
    onboarding,
    { ...task, ...updatedTask },
    status
  );

  if (status === "COMPLETED") {
    try {
      await notifyHROnboardingTaskCompleted(onboarding, {
        ...task,
        ...updatedTask
      });
    } catch (error) {
      console.error("HR onboarding task notification error:", error.message);
    }
  }

  return res.status(200).json({
    success: true,
    message: "Onboarding task updated successfully.",
    task: updatedTask,
    onboarding: serializeOnboarding(onboarding),
    notificationSent: Boolean(notification)
  });
});

const completeOnboardingInternal = async (req, res, existingOnboarding = null) => {
  const onboarding =
    existingOnboarding || (await getOnboardingOr404(req.params.id));

  if (onboarding.status === "COMPLETED") {
    throw new ApiError(409, "This onboarding is already completed.");
  }

  const documents = await prisma.onboardingDocument.findMany({
    where: { onboardingId: onboarding.id }
  });
  const tasks = await prisma.onboardingTask.findMany({
    where: { onboardingId: onboarding.id }
  });

  if (!documents.length || documents.some((doc) => doc.status !== "VERIFIED")) {
    throw new ApiError(
      409,
      "All onboarding documents must be verified before completion."
    );
  }

  if (!tasks.length || tasks.some((task) => task.status !== "COMPLETED")) {
    throw new ApiError(
      409,
      "All onboarding tasks must be completed before completion."
    );
  }

  if (!onboarding.employee.joiningDate) {
    throw new ApiError(409, "A joining date is required before completion.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.onboarding.update({
      where: { id: onboarding.id },
      data: {
        status: "COMPLETED",
        completedAt: new Date()
      }
    });
    await tx.employee.update({
      where: { id: onboarding.employeeId },
      data: { employmentStatus: "ACTIVE" }
    });
  }, {
    maxWait: 10000,
    timeout: 20000
  });

  const updated = await getOnboardingOr404(onboarding.id);
  const details = buildEmailDetails(updated);
  const candidateEmail = await sendOnboardingCompleted(details);
  const notification = await notifyOnboardingCompleted(updated);

  try {
    await notifyHROnboardingCompleted(updated);
  } catch (error) {
    console.error("HR onboarding completion notification error:", error.message);
  }

  return res.status(200).json({
    success: true,
    message: "Onboarding completed successfully.",
    onboarding: serializeOnboarding(updated),
    notificationSent: Boolean(notification),
    ...emailResults([candidateEmail])
  });
};

export const completeOnboarding = route(async (req, res) =>
  completeOnboardingInternal(req, res)
);

export const getMyOnboarding = route(async (req, res) => {
  const onboarding = await prisma.onboarding.findFirst({
    where: { employee: { userId: req.user.id } },
    include: onboardingInclude
  });

  if (!onboarding) {
    return res.status(200).json({
      success: true,
      onboarding: null,
      message: "No onboarding has been initiated for your account."
    });
  }

  return res.status(200).json({
    success: true,
    onboarding: serializeCandidate(onboarding)
  });
});

export const submitDocument = route(async (req, res) => {
  const documentId = clean(req.body?.documentId);
  const fileKey = clean(req.body?.fileKey);
  const url = clean(req.body?.url);
  const fileName = clean(req.body?.fileName);
  const mimeType = clean(req.body?.mimeType);
  const size = Number(req.body?.size);

  if (!documentId || !fileKey || !url || !fileName || !mimeType) {
    throw new ApiError(
      400,
      "Document, uploaded file details and file URL are required."
    );
  }

  if (!Number.isFinite(size) || size <= 0) {
    throw new ApiError(400, "Uploaded file size is required.");
  }

  const document = await prisma.onboardingDocument.findUnique({
    where: { id: documentId },
    include: { onboarding: { include: { employee: onboardingInclude.employee } } }
  });

  if (
    !document ||
    document.onboarding.employee.userId !== req.user.id ||
    !isDocumentUploadable(document)
  ) {
    throw new ApiError(404, "Document is not available for upload.");
  }

  validateDocumentFile({
    name: document.name,
    fileName,
    mimeType,
    size
  });

  await prisma.$transaction(async (tx) => {
    await tx.onboardingDocument.update({
      where: { id: document.id },
      data: {
        fileKey,
        url,
        fileName,
        status: "SUBMITTED",
        submittedAt: new Date(),
        verifiedAt: null,
        remarks: null
      }
    });
    await tx.onboarding.updateMany({
      where: { id: document.onboardingId, status: "INITIATED" },
      data: { status: "DOCUMENTS_PENDING" }
    });
  }, {
    maxWait: 10000,
    timeout: 20000
  });

  const updated = await prisma.onboardingDocument.findUnique({
    where: { id: document.id }
  });

  try {
    await notifyHRDocumentSubmitted(document.onboarding, {
      ...updated,
      name: document.name
    });
  } catch (error) {
    console.error("HR document notification error:", error.message);
  }

  return res.status(200).json({
    success: true,
    message: "Document submitted successfully.",
    document: serializeDocument(updated)
  });
});

export const getDocumentUrl = route(async (req, res) => {
  const document = await prisma.onboardingDocument.findUnique({
    where: { id: req.params.documentId },
    include: { onboarding: { include: { employee: onboardingInclude.employee } } }
  });

  if (!document) throw new ApiError(404, "Onboarding document not found.");

  const isOwner = document.onboarding.employee.userId === req.user.id;
  const isAdmin = req.user.role === "HR_ADMIN";

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, "You cannot access this document.");
  }

  if (!document.url && !document.fileKey) {
    throw new ApiError(404, "No document uploaded.");
  }

  const url = document.url || (await getSignedDocumentUrl(document.fileKey));

  return res.status(200).json({
    success: true,
    url,
    expiresIn: document.url ? null : 300
  });
});
