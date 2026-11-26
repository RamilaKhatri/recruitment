import { prisma } from "../config/database.js";
import {
  sendInterviewCancellation,
  sendInterviewInvitation,
  sendInterviewResult,
  sendInterviewUpdate
} from "../services/emailService.js";
import {
  notifyApplicationStatus,
  notifyInterviewCancelled,
  notifyInterviewCompleted,
  notifyInterviewRescheduled,
  notifyInterviewScheduled
} from "../services/notificationService.js";

const interviewTypes = ["ONLINE", "IN_PERSON"];
const interviewStatuses = ["SCHEDULED", "RESCHEDULED", "COMPLETED", "CANCELLED"];
const activeInterviewStatuses = ["SCHEDULED", "RESCHEDULED"];
const interviewResults = ["PASSED", "FAILED", "NO_DECISION"];
const schedulableApplicationStatuses = ["SHORTLISTED", "INTERVIEW"];

class BadRequestError extends Error {}

const interviewInclude = {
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
  interviewer: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true
    }
  },
  createdBy: {
    select: {
      id: true,
      name: true,
      email: true
    }
  }
};

const clean = (value) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const requireText = (value, label) => {
  const text = clean(value);

  if (!text) {
    throw new BadRequestError(`${label} is required.`);
  }

  return text;
};

const parseDateTime = (value, label) => {
  if (!value) {
    throw new BadRequestError(`${label} is required.`);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new BadRequestError(`${label} must be a valid date and time.`);
  }

  return date;
};

const validateSchedule = (startsAt, endsAt) => {
  const start = parseDateTime(startsAt, "Start time");
  const end = parseDateTime(endsAt, "End time");

  if (end <= start) {
    throw new BadRequestError("End time must be after start time.");
  }

  if (start <= new Date()) {
    throw new BadRequestError("Interview start time must be in the future.");
  }

  return { start, end };
};

const validateVenue = (type, meetingUrl, location) => {
  if (type === "ONLINE") {
    if (!meetingUrl) {
      throw new BadRequestError("Meeting URL is required for online interviews.");
    }

    try {
      const url = new URL(meetingUrl);

      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Invalid protocol");
      }
    } catch {
      throw new BadRequestError("Meeting URL must be a valid http or https URL.");
    }
  }

  if (type === "IN_PERSON" && !location) {
    throw new BadRequestError("Location is required for in-person interviews.");
  }
};

const validateInterviewType = (type) => {
  if (!interviewTypes.includes(type)) {
    throw new BadRequestError("Invalid interview type.");
  }

  return type;
};

const validateInterviewer = async (interviewerId) => {
  if (!interviewerId) return null;

  const interviewer = await prisma.user.findUnique({
    where: { id: interviewerId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true
    }
  });

  if (!interviewer) {
    throw new BadRequestError("Interviewer not found.");
  }

  return interviewer;
};

const findConflict = async ({
  applicationId,
  candidateId,
  interviewerId,
  startsAt,
  endsAt,
  excludeId
}) => {
  const orConditions = [
    { applicationId },
    { application: { is: { candidateId } } }
  ];

  if (interviewerId) {
    orConditions.push({ interviewerId });
  }

  return prisma.interview.findFirst({
    where: {
      status: { in: activeInterviewStatuses },
      ...(excludeId ? { id: { not: excludeId } } : {}),
      OR: orConditions,
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt }
    },
    include: interviewInclude
  });
};

const getEmailRecipient = (interview) => ({
  candidateName: interview.application.candidate.name || "Candidate",
  candidateEmail: interview.application.candidate.email,
  jobTitle: interview.application.jobVacancy.title,
  title: interview.title,
  round: interview.round,
  type: interview.type,
  startsAt: interview.startsAt,
  endsAt: interview.endsAt,
  meetingUrl: interview.meetingUrl,
  location: interview.location,
  instructions: interview.instructions,
  interviewerName:
    interview.interviewer?.name || interview.interviewerName || "HR Team"
});

const responseWithEmail = (res, status, payload, interview, email) =>
  res.status(status).json({
    ...payload,
    interview,
    emailSent: Boolean(email?.sent),
    emailError: email?.error || null
  });

const handleControllerError = (res, error, fallback) => {
  if (error instanceof BadRequestError) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Interview not found."
    });
  }

  console.error(fallback, error);

  return res.status(500).json({
    success: false,
    message: "Unable to complete interview request."
  });
};

export const getInterviewers = async (req, res) => {
  try {
    const interviewers = await prisma.user.findMany({
      where: { role: "HR_ADMIN" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      },
      orderBy: { name: "asc" }
    });

    return res.status(200).json({
      success: true,
      count: interviewers.length,
      interviewers
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Get interviewers error:"
    );
  }
};

export const getInterviews = async (req, res) => {
  try {
    const { filter = "all", status, search } = req.query;
    const where = {};

    if (filter === "upcoming") {
      where.status = { in: activeInterviewStatuses };
      where.startsAt = { gte: new Date() };
    } else if (filter === "completed") {
      where.status = "COMPLETED";
    } else if (filter === "cancelled") {
      where.status = "CANCELLED";
    }

    if (status) {
      if (!interviewStatuses.includes(status)) {
        throw new BadRequestError("Invalid interview status.");
      }

      where.status = status;
    }

    if (search && clean(search)) {
      const term = clean(search);

      where.OR = [
        { title: { contains: term, mode: "insensitive" } },
        {
          application: {
            is: {
              candidate: {
                is: {
                  name: { contains: term, mode: "insensitive" }
                }
              }
            }
          }
        },
        {
          application: {
            is: {
              jobVacancy: {
                is: {
                  title: { contains: term, mode: "insensitive" }
                }
              }
            }
          }
        }
      ];
    }

    const interviews = await prisma.interview.findMany({
      where,
      include: interviewInclude,
      orderBy: {
        startsAt: filter === "upcoming" ? "asc" : "desc"
      }
    });

    return res.status(200).json({
      success: true,
      count: interviews.length,
      interviews
    });
  } catch (error) {
    return handleControllerError(res, error, "Get interviews error:");
  }
};

export const getInterviewById = async (req, res) => {
  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
      include: interviewInclude
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found."
      });
    }

    return res.status(200).json({
      success: true,
      interview
    });
  } catch (error) {
    return handleControllerError(res, error, "Get interview details error:");
  }
};

export const getMyInterviews = async (req, res) => {
  try {
    const { filter = "all" } = req.query;
    const where = {
      application: { candidateId: req.user.id }
    };

    if (filter === "upcoming") {
      where.status = { in: activeInterviewStatuses };
      where.startsAt = { gte: new Date() };
    } else if (filter === "completed") {
      where.status = "COMPLETED";
    } else if (filter === "cancelled") {
      where.status = "CANCELLED";
    }

    const interviews = await prisma.interview.findMany({
      where,
      include: interviewInclude,
      orderBy: {
        startsAt: filter === "upcoming" ? "asc" : "desc"
      }
    });

    return res.status(200).json({
      success: true,
      count: interviews.length,
      interviews
    });
  } catch (error) {
    return handleControllerError(res, error, "Get my interviews error:");
  }
};

export const createInterview = async (req, res) => {
  try {
    const {
      applicationId,
      title,
      round,
      type,
      startsAt,
      endsAt,
      meetingUrl,
      location,
      instructions,
      internalNotes,
      interviewerId,
      interviewerName
    } = req.body;

    if (!applicationId) {
      throw new BadRequestError("Application is required.");
    }

    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      include: interviewInclude.application.include
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    if (!schedulableApplicationStatuses.includes(application.status)) {
      return res.status(400).json({
        success: false,
        message:
          "Only shortlisted or interview-stage applications can be scheduled."
      });
    }

    const interviewTitle = requireText(title, "Interview title");
    const interviewRound = requireText(round, "Interview round");
    const interviewType = validateInterviewType(type);
    const schedule = validateSchedule(startsAt, endsAt);
    const meetingLink = clean(meetingUrl);
    const interviewLocation = clean(location);

    validateVenue(interviewType, meetingLink, interviewLocation);

    const interviewer = await validateInterviewer(clean(interviewerId));

    const conflict = await findConflict({
      applicationId,
      candidateId: application.candidateId,
      interviewerId: interviewer?.id,
      startsAt: schedule.start,
      endsAt: schedule.end
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message:
          "Scheduling conflict: this candidate or interviewer already has an interview at that time."
      });
    }

    const interview = await prisma.interview.create({
      data: {
        title: interviewTitle,
        round: interviewRound,
        type: interviewType,
        startsAt: schedule.start,
        endsAt: schedule.end,
        meetingUrl: interviewType === "ONLINE" ? meetingLink : null,
        location: interviewType === "IN_PERSON" ? interviewLocation : null,
        instructions: clean(instructions),
        internalNotes: clean(internalNotes),
        interviewerId: interviewer?.id,
        interviewerName: interviewer
          ? interviewer.name
          : clean(interviewerName),
        applicationId,
        createdById: req.user.id
      },
      include: interviewInclude
    });

    if (application.status === "SHORTLISTED") {
      await prisma.application.update({
        where: { id: applicationId },
        data: { status: "INTERVIEW" }
      });
    }

    const email = await sendInterviewInvitation(getEmailRecipient(interview));
    await notifyInterviewScheduled(interview);

    return responseWithEmail(
      res,
      201,
      {
        success: true,
        message: email.sent
          ? "Interview scheduled and candidate notified."
          : "Interview scheduled, but the email notification was not sent."
      },
      interview,
      email
    );
  } catch (error) {
    return handleControllerError(res, error, "Create interview error:");
  }
};

export const updateInterview = async (req, res) => {
  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
      include: interviewInclude
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found."
      });
    }

    if (["CANCELLED", "COMPLETED"].includes(interview.status)) {
      return res.status(400).json({
        success: false,
        message: "Only scheduled interviews can be edited or rescheduled."
      });
    }

    const body = req.body;
    const data = {};
    const finalType = body.type !== undefined
      ? validateInterviewType(body.type)
      : interview.type;

    if (body.title !== undefined) {
      data.title = requireText(body.title, "Interview title");
    }

    if (body.round !== undefined) {
      data.round = requireText(body.round, "Interview round");
    }

    if (body.type !== undefined) {
      data.type = finalType;
    }

    if (body.instructions !== undefined) {
      data.instructions = clean(body.instructions);
    }

    if (body.internalNotes !== undefined) {
      data.internalNotes = clean(body.internalNotes);
    }

    if (body.interviewerId !== undefined) {
      const interviewer = await validateInterviewer(clean(body.interviewerId));

      data.interviewerId = interviewer?.id || null;
      data.interviewerName = interviewer
        ? interviewer.name
        : clean(body.interviewerName);
    } else if (body.interviewerName !== undefined) {
      data.interviewerName = clean(body.interviewerName);
    }

    const scheduleChanged =
      body.startsAt !== undefined || body.endsAt !== undefined;

    if (scheduleChanged) {
      const schedule = validateSchedule(
        body.startsAt !== undefined ? body.startsAt : interview.startsAt,
        body.endsAt !== undefined ? body.endsAt : interview.endsAt
      );

      const conflict = await findConflict({
        applicationId: interview.applicationId,
        candidateId: interview.application.candidateId,
        interviewerId: data.interviewerId !== undefined
          ? data.interviewerId
          : interview.interviewerId,
        startsAt: schedule.start,
        endsAt: schedule.end,
        excludeId: interview.id
      });

      if (conflict) {
        return res.status(409).json({
          success: false,
          message:
            "Scheduling conflict: this candidate or interviewer already has an interview at that time."
        });
      }

      data.startsAt = schedule.start;
      data.endsAt = schedule.end;
      data.status = "RESCHEDULED";
    }

    const finalMeetingUrl =
      body.meetingUrl !== undefined ? clean(body.meetingUrl) : interview.meetingUrl;
    const finalLocation =
      body.location !== undefined ? clean(body.location) : interview.location;

    if (
      body.meetingUrl !== undefined ||
      body.location !== undefined ||
      body.type !== undefined ||
      scheduleChanged
    ) {
      validateVenue(finalType, finalMeetingUrl, finalLocation);

      data.meetingUrl = finalType === "ONLINE" ? finalMeetingUrl : null;
      data.location = finalType === "IN_PERSON" ? finalLocation : null;
    }

    const updatedInterview = await prisma.interview.update({
      where: { id: interview.id },
      data,
      include: interviewInclude
    });

    if (updatedInterview.application.status === "SHORTLISTED") {
      await prisma.application.update({
        where: { id: updatedInterview.applicationId },
        data: { status: "INTERVIEW" }
      });
      updatedInterview.application.status = "INTERVIEW";
    }

    const email = await sendInterviewUpdate(
      getEmailRecipient(updatedInterview)
    );

    if (scheduleChanged) {
      await notifyInterviewRescheduled(updatedInterview);
    }

    return responseWithEmail(
      res,
      200,
      {
        success: true,
        message: email.sent
          ? scheduleChanged
            ? "Interview rescheduled and candidate notified."
            : "Interview updated and candidate notified."
          : scheduleChanged
            ? "Interview rescheduled, but the email notification was not sent."
            : "Interview updated, but the email notification was not sent."
      },
      updatedInterview,
      email
    );
  } catch (error) {
    return handleControllerError(res, error, "Update interview error:");
  }
};

export const cancelInterview = async (req, res) => {
  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
      include: interviewInclude
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found."
      });
    }

    if (interview.status === "CANCELLED") {
      return res.status(400).json({
        success: false,
        message: "Interview is already cancelled."
      });
    }

    if (interview.status === "COMPLETED") {
      return res.status(400).json({
        success: false,
        message: "Completed interviews cannot be cancelled."
      });
    }

    const updatedInterview = await prisma.interview.update({
      where: { id: interview.id },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancellationReason: clean(req.body.reason)
      },
      include: interviewInclude
    });

    const email = await sendInterviewCancellation({
      ...getEmailRecipient(updatedInterview),
      reason: updatedInterview.cancellationReason
    });
    await notifyInterviewCancelled(updatedInterview);

    return responseWithEmail(
      res,
      200,
      {
        success: true,
        message: email.sent
          ? "Interview cancelled and candidate notified."
          : "Interview cancelled, but the email notification was not sent."
      },
      updatedInterview,
      email
    );
  } catch (error) {
    return handleControllerError(res, error, "Cancel interview error:");
  }
};

export const completeInterview = async (req, res) => {
  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
      include: interviewInclude
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found."
      });
    }

    if (interview.status === "CANCELLED") {
      return res.status(400).json({
        success: false,
        message: "Cancelled interviews cannot be completed."
      });
    }

    const feedback = requireText(req.body.feedback, "Interview feedback");
    const result = req.body.result;

    if (!interviewResults.includes(result)) {
      throw new BadRequestError("Invalid interview result.");
    }

    const applicationStatus =
      result === "PASSED"
        ? "SELECTED"
        : result === "FAILED"
          ? "REJECTED"
          : "INTERVIEW";

    const updatedInterview = await prisma.interview.update({
      where: { id: interview.id },
      data: {
        status: "COMPLETED",
        completedAt: interview.completedAt || new Date(),
        feedback,
        result
      },
      include: interviewInclude
    });

    await prisma.application.update({
      where: { id: interview.applicationId },
      data: { status: applicationStatus }
    });

    const email = await sendInterviewResult({
      ...getEmailRecipient(updatedInterview),
      result,
      applicationStatus
    });

    await notifyApplicationStatus(
      {
        id: interview.applicationId,
        candidateId: interview.application.candidateId,
        status: applicationStatus
      },
      updatedInterview.application.jobVacancy?.title
    );
    await notifyInterviewCompleted(updatedInterview);

    return responseWithEmail(
      res,
      200,
      {
        success: true,
        message: email.sent
          ? "Interview completed and candidate notified."
          : "Interview completed, but the email notification was not sent.",
        applicationStatus
      },
      updatedInterview,
      email
    );
  } catch (error) {
    return handleControllerError(res, error, "Complete interview error:");
  }
};
