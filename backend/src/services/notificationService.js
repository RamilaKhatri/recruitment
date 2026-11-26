import { prisma } from "../config/database.js";

const formatWhen = (value) => {
  if (!value) return "the scheduled time";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "the scheduled time";

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const jobTitleOf = (record) =>
  record?.jobVacancy?.title ||
  record?.jobTitle ||
  record?.application?.jobVacancy?.title ||
  "your application";

const candidateIdOf = (record) =>
  record?.candidateId || record?.application?.candidateId || null;

export const createNotification = async ({
  userId,
  title,
  message,
  type,
  relatedApplicationId = null,
  relatedEntityType = null,
  relatedEntityId = null,
  eventKey
}) => {
  if (!userId || !eventKey) return null;

  try {
    return await prisma.notification.upsert({
      where: { eventKey },
      create: {
        userId,
        title,
        message,
        type,
        relatedApplicationId,
        relatedEntityType,
        relatedEntityId,
        eventKey
      },
      update: {}
    });
  } catch (error) {
    console.error("Create notification error:", error);
    return null;
  }
};

const applicationNotification = (status) => {
  const map = {
    SUBMITTED: {
      type: "APPLICATION_SUBMITTED",
      title: "Application submitted",
      message: (jobTitle) => `Your application for ${jobTitle} was submitted successfully.`
    },
    UNDER_REVIEW: {
      type: "APPLICATION_UNDER_REVIEW",
      title: "Application under review",
      message: (jobTitle) => `Your application for ${jobTitle} is now under review.`
    },
    SHORTLISTED: {
      type: "APPLICATION_SHORTLISTED",
      title: "You have been shortlisted",
      message: (jobTitle) => `You have been shortlisted for ${jobTitle}.`
    },
    INTERVIEW: {
      type: "APPLICATION_INTERVIEW",
      title: "Interview stage",
      message: (jobTitle) => `Your application for ${jobTitle} has moved to the interview stage.`
    },
    SELECTED: {
      type: "APPLICATION_SELECTED",
      title: "Application selected",
      message: (jobTitle) => `Congratulations! Your application for ${jobTitle} has been selected.`
    },
    REJECTED: {
      type: "APPLICATION_REJECTED",
      title: "Application update",
      message: (jobTitle) => `Your application for ${jobTitle} was not successful.`
    },
    WITHDRAWN: {
      type: "APPLICATION_WITHDRAWN",
      title: "Application withdrawn",
      message: (jobTitle) => `Your application for ${jobTitle} has been withdrawn.`
    }
  };

  return (
    map[status] || {
      type: "APPLICATION_STATUS_CHANGED",
      title: "Application status updated",
      message: (jobTitle) => `Your application for ${jobTitle} status changed to ${status}.`
    }
  );
};

export const notifyApplicationSubmitted = async (application) => {
  const details = applicationNotification("SUBMITTED");
  const jobTitle = jobTitleOf(application);

  return createNotification({
    userId: candidateIdOf(application),
    title: details.title,
    message: details.message(jobTitle),
    type: details.type,
    relatedApplicationId: application?.id,
    relatedEntityType: "APPLICATION",
    relatedEntityId: application?.id,
    eventKey: `application:${application?.id}:submitted`
  });
};

export const notifyApplicationStatus = async (application, jobTitle) => {
  const status = application?.status;
  const details = applicationNotification(status);
  const title = jobTitle || jobTitleOf(application);
  const message = jobTitle
    ? details.message(title)
    : `Your application status changed to ${String(status || "UNKNOWN").replace(/_/g, " ")}.`;

  return createNotification({
    userId: candidateIdOf(application),
    title: details.title,
    message,
    type: details.type,
    relatedApplicationId: application?.id,
    relatedEntityType: "APPLICATION",
    relatedEntityId: application?.id,
    eventKey: `application:${application?.id}:status:${status}`
  });
};

const interviewNotification = (interview, { title, message, type, eventKey }) =>
  createNotification({
    userId: candidateIdOf(interview),
    title,
    message: message(jobTitleOf(interview)),
    type,
    relatedApplicationId: interview?.applicationId,
    relatedEntityType: "INTERVIEW",
    relatedEntityId: interview?.id,
    eventKey
  });

export const notifyInterviewScheduled = async (interview) =>
  interviewNotification(interview, {
    title: "Interview scheduled",
    message: (jobTitle) =>
      `Your ${interview.round} interview for ${jobTitle} is scheduled for ${formatWhen(interview.startsAt)}.`,
    type: "INTERVIEW_SCHEDULED",
    eventKey: `interview:${interview?.id}:scheduled`
  });

export const notifyInterviewRescheduled = async (interview) =>
  interviewNotification(interview, {
    title: "Interview rescheduled",
    message: (jobTitle) =>
      `Your ${interview.round} interview for ${jobTitle} was rescheduled to ${formatWhen(interview.startsAt)}.`,
    type: "INTERVIEW_RESCHEDULED",
    eventKey: `interview:${interview?.id}:rescheduled:${new Date(interview?.startsAt).toISOString()}`
  });

export const notifyInterviewCancelled = async (interview) =>
  interviewNotification(interview, {
    title: "Interview cancelled",
    message: (jobTitle) => `Your ${interview.round} interview for ${jobTitle} was cancelled.`,
    type: "INTERVIEW_CANCELLED",
    eventKey: `interview:${interview?.id}:cancelled`
  });

export const notifyInterviewCompleted = async (interview) =>
  interviewNotification(interview, {
    title: "Interview completed",
    message: (jobTitle) => `Your ${interview.round} interview for ${jobTitle} has been completed.`,
    type: "INTERVIEW_COMPLETED",
    eventKey: `interview:${interview?.id}:completed`
  });

const offerNotification = (offer, { title, message, type, eventKey }) =>
  createNotification({
    userId: candidateIdOf(offer),
    title,
    message,
    type,
    relatedApplicationId: offer?.applicationId,
    relatedEntityType: "OFFER",
    relatedEntityId: offer?.id,
    eventKey
  });

export const notifyOfferReceived = async (offer) =>
  offerNotification(offer, {
    title: "Offer received",
    message: `You received an offer for ${jobTitleOf(offer)}. Review it before the expiry date.`,
    type: "OFFER_RECEIVED",
    eventKey: `offer:${offer?.id}:received:${offer?.sentCount || 1}`
  });

export const notifyOfferUpdated = async (offer) =>
  offerNotification(offer, {
    title: "Offer updated",
    message: `The details of your offer for ${jobTitleOf(offer)} have been revised.`,
    type: "OFFER_UPDATED",
    eventKey: `offer:${offer?.id}:updated:${offer?.revisionCount || 1}`
  });

export const notifyOfferAccepted = async (offer) =>
  offerNotification(offer, {
    title: "Offer accepted",
    message: `You accepted the offer for ${jobTitleOf(offer)}.`,
    type: "OFFER_ACCEPTED",
    eventKey: `offer:${offer?.id}:accepted`
  });

export const notifyOfferRejected = async (offer) =>
  offerNotification(offer, {
    title: "Offer declined",
    message: `You declined the offer for ${jobTitleOf(offer)}.`,
    type: "OFFER_REJECTED",
    eventKey: `offer:${offer?.id}:rejected`
  });

export const notifyOfferWithdrawn = async (offer) =>
  offerNotification(offer, {
    title: "Offer withdrawn",
    message: `The offer for ${jobTitleOf(offer)} has been withdrawn.`,
    type: "OFFER_WITHDRAWN",
    eventKey: `offer:${offer?.id}:withdrawn`
  });

const onboardingNotification = (onboarding, { title, message, type, eventKey }) =>
  createNotification({
    userId: onboarding?.employee?.userId || null,
    title,
    message,
    type,
    relatedApplicationId: onboarding?.employee?.applicationId || null,
    relatedEntityType: "ONBOARDING",
    relatedEntityId: onboarding?.id || null,
    eventKey
  });

export const notifyOnboardingInitiated = async (onboarding) =>
  onboardingNotification(onboarding, {
    title: "Onboarding started",
    message: `Your onboarding for ${jobTitleOf(onboarding?.employee || onboarding)} has been initiated.`,
    type: "ONBOARDING_INITIATED",
    eventKey: `onboarding:${onboarding?.id}:initiated`
  });

export const notifyOnboardingStatus = async (onboarding, status) =>
  onboardingNotification(onboarding, {
    title: "Onboarding status updated",
    message: `Your onboarding is now ${String(status || "UNKNOWN").toLowerCase().replace(/_/g, " ")}.`,
    type: "ONBOARDING_STATUS_CHANGED",
    eventKey: `onboarding:${onboarding?.id}:status:${status}:${onboarding?.updatedAt?.toISOString?.() || Date.now()}`
  });

export const notifyOnboardingDocumentReviewed = async (
  onboarding,
  document,
  status
) =>
  onboardingNotification(onboarding, {
    title: status === "VERIFIED" ? "Document verified" : "Document needs attention",
    message: `${document?.name || "Your onboarding document"} was ${status === "VERIFIED" ? "verified" : "rejected"}.`,
    type: status === "VERIFIED" ? "ONBOARDING_DOCUMENT_VERIFIED" : "ONBOARDING_DOCUMENT_REJECTED",
    eventKey: `onboarding:${onboarding?.id}:document:${document?.id}:${status}:${document?.updatedAt?.toISOString?.() || Date.now()}`
  });

export const notifyOnboardingTaskUpdated = async (onboarding, task, status) =>
  onboardingNotification(onboarding, {
    title: status === "COMPLETED" ? "Onboarding task completed" : "Onboarding task updated",
    message: `${task?.title || "Your onboarding task"} is now ${String(status || "PENDING").toLowerCase().replace(/_/g, " ")}.`,
    type: "ONBOARDING_TASK_UPDATED",
    eventKey: `onboarding:${onboarding?.id}:task:${task?.id}:${status}:${task?.updatedAt?.toISOString?.() || Date.now()}`
  });

export const notifyOnboardingCompleted = async (onboarding) =>
  onboardingNotification(onboarding, {
    title: "Onboarding completed",
    message: `Your onboarding for ${jobTitleOf(onboarding?.employee || onboarding)} has been completed.`,
    type: "ONBOARDING_COMPLETED",
    eventKey: `onboarding:${onboarding?.id}:completed`
  });

const hrAdminIds = async () => {
  const admins = await prisma.user.findMany({
    where: { role: "HR_ADMIN" },
    select: { id: true }
  });

  return admins.map((admin) => admin.id);
};

const notifyHRUsers = async ({
  title,
  message,
  type,
  relatedApplicationId = null,
  relatedEntityType = null,
  relatedEntityId = null,
  eventKey
}) => {
  const ids = await hrAdminIds();

  return Promise.all(
    ids.map((userId) =>
      createNotification({
        userId,
        title,
        message,
        type,
        relatedApplicationId,
        relatedEntityType,
        relatedEntityId,
        eventKey: `${eventKey}:hr:${userId}`
      })
    )
  );
};

const candidateNameOf = (record) =>
  record?.candidate?.name ||
  record?.application?.candidate?.name ||
  record?.employee?.user?.name ||
  "A candidate";

export const notifyHRNewCandidateRegistration = async (user) =>
  notifyHRUsers({
    title: "New candidate registered",
    message: `${candidateNameOf(user)} created a candidate account.`,
    type: "HR_CANDIDATE_REGISTERED",
    relatedEntityType: "CANDIDATE",
    relatedEntityId: user?.id || null,
    eventKey: `candidate:${user?.id}:registered`
  });

export const notifyHRApplicationSubmitted = async (
  application,
  candidate,
  jobTitle
) =>
  notifyHRUsers({
    title: "New application submitted",
    message: `${candidateNameOf(candidate || application)} applied for ${jobTitle || jobTitleOf(application)}.`,
    type: "HR_APPLICATION_SUBMITTED",
    relatedApplicationId: application?.id || null,
    relatedEntityType: "APPLICATION",
    relatedEntityId: application?.id || null,
    eventKey: `application:${application?.id}:hr:submitted`
  });

export const notifyHRApplicationWithdrawn = async (
  application,
  candidate,
  jobTitle
) =>
  notifyHRUsers({
    title: "Application withdrawn",
    message: `${candidateNameOf(candidate || application)} withdrew the application for ${jobTitle || jobTitleOf(application)}.`,
    type: "HR_APPLICATION_WITHDRAWN",
    relatedApplicationId: application?.id || null,
    relatedEntityType: "APPLICATION",
    relatedEntityId: application?.id || null,
    eventKey: `application:${application?.id}:hr:withdrawn`
  });

export const notifyHROfferResponse = async (offer, status, reason) => {
  const accepted = status === "ACCEPTED";

  return notifyHRUsers({
    title: accepted ? "Offer accepted" : "Offer declined",
    message: `${candidateNameOf(offer)} ${accepted ? "accepted" : "declined"} the offer for ${jobTitleOf(offer)}.${reason ? ` Reason: ${reason}` : ""}`,
    type: accepted ? "HR_OFFER_ACCEPTED" : "HR_OFFER_REJECTED",
    relatedApplicationId: offer?.applicationId || null,
    relatedEntityType: "OFFER",
    relatedEntityId: offer?.id || null,
    eventKey: `offer:${offer?.id}:hr:response:${status}`
  });
};

export const notifyHROnboardingInitiated = async (onboarding) =>
  notifyHRUsers({
    title: "Onboarding initiated",
    message: `${candidateNameOf(onboarding)} started onboarding for ${jobTitleOf(onboarding?.employee || onboarding)}.`,
    type: "HR_ONBOARDING_INITIATED",
    relatedApplicationId: onboarding?.employee?.applicationId || null,
    relatedEntityType: "ONBOARDING",
    relatedEntityId: onboarding?.id || null,
    eventKey: `onboarding:${onboarding?.id}:hr:initiated`
  });

export const notifyHRDocumentSubmitted = async (onboarding, document) =>
  notifyHRUsers({
    title: "Onboarding document submitted",
    message: `${candidateNameOf(onboarding)} submitted ${document?.name || "an onboarding document"} for review.`,
    type: "HR_ONBOARDING_DOCUMENT_SUBMITTED",
    relatedApplicationId: onboarding?.employee?.applicationId || null,
    relatedEntityType: "ONBOARDING",
    relatedEntityId: onboarding?.id || null,
    eventKey: `onboarding:${onboarding?.id}:document:${document?.id}:hr:submitted:${document?.updatedAt?.toISOString?.() || Date.now()}`
  });

export const notifyHROnboardingTaskCompleted = async (onboarding, task) =>
  notifyHRUsers({
    title: "Onboarding task completed",
    message: `${candidateNameOf(onboarding)} completed ${task?.title || "an onboarding task"}.`,
    type: "HR_ONBOARDING_TASK_COMPLETED",
    relatedApplicationId: onboarding?.employee?.applicationId || null,
    relatedEntityType: "ONBOARDING",
    relatedEntityId: onboarding?.id || null,
    eventKey: `onboarding:${onboarding?.id}:task:${task?.id}:hr:completed:${task?.updatedAt?.toISOString?.() || Date.now()}`
  });

export const notifyHROnboardingCompleted = async (onboarding) =>
  notifyHRUsers({
    title: "Onboarding completed",
    message: `${candidateNameOf(onboarding)} completed onboarding for ${jobTitleOf(onboarding?.employee || onboarding)}.`,
    type: "HR_ONBOARDING_COMPLETED",
    relatedApplicationId: onboarding?.employee?.applicationId || null,
    relatedEntityType: "ONBOARDING",
    relatedEntityId: onboarding?.id || null,
    eventKey: `onboarding:${onboarding?.id}:hr:completed`
  });
