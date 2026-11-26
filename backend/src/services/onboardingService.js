import { UTApi } from "uploadthing/server";

import { getFrontendUrl } from "../config/app.js";
import { prisma } from "../config/database.js";

export const EMPLOYMENT_STATUSES = [
  "PENDING_ONBOARDING",
  "ACTIVE",
  "ON_HOLD",
  "TERMINATED"
];

export const ONBOARDING_STATUSES = [
  "INITIATED",
  "DOCUMENTS_PENDING",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED"
];

export const DOCUMENT_STATUSES = ["PENDING", "SUBMITTED", "VERIFIED", "REJECTED"];

export const TASK_STATUSES = ["PENDING", "IN_PROGRESS", "COMPLETED"];

export const ONBOARDING_DOCUMENT_MAX_SIZE = 4 * 1024 * 1024;

export const ONBOARDING_PDF_TYPES = ["application/pdf"];

export const ONBOARDING_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp"
];

export const isPhotoDocument = (name) =>
  /passport|photo|photograph/i.test(name || "");

export const getAllowedDocumentTypes = (name) =>
  isPhotoDocument(name) ? ONBOARDING_IMAGE_TYPES : ONBOARDING_PDF_TYPES;

export const validateDocumentFile = ({ name, fileName, mimeType, size }) => {
  const allowedTypes = getAllowedDocumentTypes(name);
  const allowedExtensions = isPhotoDocument(name)
    ? /\.(jpe?g|png|webp)$/i
    : /\.pdf$/i;

  if (!fileName || !allowedExtensions.test(fileName)) {
    throw new ApiError(
      400,
      isPhotoDocument(name)
        ? "Passport-size photographs must be JPG, JPEG, PNG or WEBP files."
        : "This document must be a PDF file."
    );
  }

  if (!mimeType || !allowedTypes.includes(mimeType)) {
    throw new ApiError(
      400,
      isPhotoDocument(name)
        ? "Invalid photo file type. Use JPG, JPEG, PNG or WEBP."
        : "Invalid document file type. Use PDF."
    );
  }

  if (Number(size) > ONBOARDING_DOCUMENT_MAX_SIZE) {
    throw new ApiError(400, "Document files must be 4MB or smaller.");
  }
};

export const DEFAULT_DOCUMENTS = [
  "Citizenship or National ID",
  "Educational certificates",
  "Experience certificates",
  "Passport-size photograph"
];

export const DEFAULT_TASKS = [
  {
    title: "Confirm personal details",
    description: "Verify your contact details and emergency contact information."
  },
  {
    title: "Submit signed offer letter",
    description: "Upload the signed copy of your offer letter."
  },
  {
    title: "Complete joining formalities",
    description: "Finish all HR formalities before your joining date."
  }
];

export const onboardingInclude = {
  employee: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true
        }
      },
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
      department: true
    }
  },
  documents: {
    orderBy: { createdAt: "asc" }
  },
  tasks: {
    orderBy: { createdAt: "asc" }
  }
};

export const eligibleOfferSelect = {
  id: true,
  status: true,
  jobTitle: true,
  joiningDate: true,
  acceptedAt: true,
  sentAt: true,
  expiryDate: true,
  applicationId: true,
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
  }
};

export const clean = (value) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const parseDate = (value, label, { required = true } = {}) => {
  if (value === undefined || value === null || value === "") {
    if (required) throw new ApiError(400, `${label} is required.`);
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, `${label} must be a valid date.`);
  }

  return date;
};

export const parseEnum = (value, allowed, label, fallback = null) => {
  const parsed = String(value ?? "").trim().toUpperCase();

  if (!parsed) {
    if (fallback) return fallback;
    throw new ApiError(400, `${label} is required.`);
  }

  if (!allowed.includes(parsed)) {
    throw new ApiError(400, `Invalid ${label.toLowerCase()}.`);
  }

  return parsed;
};

export const getOnboardingOr404 = async (id) => {
  const where = {
    OR: [{ id }, { employeeId: id }]
  };

  const onboarding = await prisma.onboarding.findFirst({
    where,
    include: onboardingInclude
  });

  if (!onboarding) {
    throw new ApiError(404, "Onboarding record not found.");
  }

  return onboarding;
};

export const serializeDocument = (document) => {
  const { url, fileKey, ...rest } = document;

  return {
    ...rest,
    hasDocument: Boolean(url || fileKey),
    fileName: document.fileName || null
  };
};

export const serializeOnboarding = (onboarding) => {
  const documents = (onboarding.documents || []).map(serializeDocument);
  const tasks = onboarding.tasks || [];
  const verifiedDocuments = documents.filter(
    (document) => document.status === "VERIFIED"
  ).length;
  const completedTasks = tasks.filter((task) => task.status === "COMPLETED").length;
  const totalSteps = documents.length + tasks.length;
  const doneSteps = verifiedDocuments + completedTasks;

  return {
    ...onboarding,
    documents,
    tasks,
    employee: {
      id: onboarding.employee.id,
      userId: onboarding.employee.userId,
      applicationId: onboarding.employee.applicationId,
      employeeCode: onboarding.employee.employeeCode,
      jobTitle: onboarding.employee.jobTitle,
      joiningDate: onboarding.employee.joiningDate,
      employmentStatus: onboarding.employee.employmentStatus,
      department: onboarding.employee.department,
      candidate: onboarding.employee.application?.candidate || onboarding.employee.user,
      jobVacancy: onboarding.employee.application?.jobVacancy || null
    },
    progress: {
      documents: {
        total: documents.length,
        verified: verifiedDocuments
      },
      tasks: {
        total: tasks.length,
        completed: completedTasks
      },
      percent: totalSteps ? Math.round((doneSteps / totalSteps) * 100) : 0
    }
  };
};

export const serializeCandidate = (onboarding) => {
  const serialized = serializeOnboarding(onboarding);

  return {
    ...serialized,
    employee: {
      id: serialized.employee.id,
      employeeCode: serialized.employee.employeeCode,
      jobTitle: serialized.employee.jobTitle,
      joiningDate: serialized.employee.joiningDate,
      employmentStatus: serialized.employee.employmentStatus,
      department: serialized.employee.department,
      jobVacancy: serialized.employee.jobVacancy
    }
  };
};

export const buildEmailDetails = (onboarding, extra = {}) => ({
  candidateName:
    onboarding.employee?.application?.candidate?.name ||
    onboarding.employee?.user?.name ||
    "Candidate",
  candidateEmail:
    onboarding.employee?.application?.candidate?.email ||
    onboarding.employee?.user?.email,
  employeeCode: onboarding.employee?.employeeCode,
  jobTitle: onboarding.employee?.jobTitle,
  joiningDate: onboarding.employee?.joiningDate,
  dashboardUrl: `${getFrontendUrl()}/my-onboarding?onboarding=${encodeURIComponent(onboarding.id)}`,
  ...extra
});

export const generateEmployeeCode = async (client = prisma) => {
  const year = new Date().getFullYear();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = Math.floor(Math.random() * 1000000)
      .toString()
      .padStart(6, "0");
    const code = `EMP-${year}-${suffix}`;
    const existing = await client.employee.findUnique({
      where: { employeeCode: code },
      select: { id: true }
    });

    if (!existing) return code;
  }

  throw new ApiError(500, "Unable to generate a unique employee code.");
};

export const getSignedDocumentUrl = async (fileKey) => {
  if (!fileKey) {
    throw new ApiError(404, "No document has been uploaded for this requirement.");
  }

  try {
    const utApi = new UTApi();
    const result = await utApi.generateSignedURL(fileKey, {
      expiresIn: "5m"
    });

    return result.ufsUrl;
  } catch (error) {
    console.error("Generate onboarding document URL error:", error);
    throw new ApiError(500, "Unable to create a secure document link.");
  }
};

export const isDocumentUploadable = (document) =>
  document.status === "PENDING" ||
  document.status === "REJECTED" ||
  (document.status === "SUBMITTED" && !document.fileKey);
