export const APPLICATION_STATUSES = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
  "WITHDRAWN"
];

export const UPDATABLE_APPLICATION_STATUSES = [
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED"
];

export const INTERVIEW_TYPES = ["ONLINE", "IN_PERSON"];

export const INTERVIEW_STATUSES = [
  "SCHEDULED",
  "RESCHEDULED",
  "COMPLETED",
  "CANCELLED"
];

export const INTERVIEW_RESULTS = ["PASSED", "FAILED", "NO_DECISION"];

export const OFFER_STATUSES = [
  "DRAFT",
  "SENT",
  "ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
  "EXPIRED"
];

export const JOB_STATUSES = ["DRAFT", "PUBLISHED", "CLOSED"];

export const ONBOARDING_STATUSES = [
  "INITIATED",
  "DOCUMENTS_PENDING",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED"
];

export const EMPLOYMENT_STATUSES = [
  "PENDING_ONBOARDING",
  "ACTIVE",
  "ON_HOLD",
  "TERMINATED"
];

export const DOCUMENT_STATUSES = ["PENDING", "SUBMITTED", "VERIFIED", "REJECTED"];

export const TASK_STATUSES = ["PENDING", "IN_PROGRESS", "COMPLETED"];

export const EMPLOYMENT_TYPES = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "TEMPORARY"
];

const STATUS_LABELS = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  SELECTED: "Selected",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
  FULL_TIME: "Full time",
  PART_TIME: "Part time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  TEMPORARY: "Temporary",
  ONLINE: "Online",
  IN_PERSON: "In person",
  SCHEDULED: "Scheduled",
  RESCHEDULED: "Rescheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  PASSED: "Passed",
  FAILED: "Failed",
  NO_DECISION: "No decision",
  SENT: "Sent",
  ACCEPTED: "Accepted",
  EXPIRED: "Expired",
  INITIATED: "Initiated",
  DOCUMENTS_PENDING: "Documents pending",
  IN_PROGRESS: "In progress",
  ON_HOLD: "On hold",
  PENDING_ONBOARDING: "Pending onboarding",
  ACTIVE: "Active",
  TERMINATED: "Terminated",
  PENDING: "Pending",
  VERIFIED: "Verified"
};

export const getStatusLabel = (status) =>
  STATUS_LABELS[status] ||
  String(status || "Unknown")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

export const formatDate = (value) => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
};

export const formatDateTime = (value) => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

export const formatTime = (value) => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit"
  });
};

export const formatAmount = (value, currency = "") => {
  if (value === null || value === undefined || value === "") return "N/A";

  const amount = Number(value);

  if (!Number.isFinite(amount)) return String(value);

  const formatted = amount.toLocaleString(undefined, {
    maximumFractionDigits: 2
  });

  return currency ? `${currency} ${formatted}` : formatted;
};

export const toDateTimeLocal = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};
