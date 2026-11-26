
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatWhen = (value) => {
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

const formatMoney = (value, currency = "NPR") => {
  if (value === null || value === undefined || value === "") return "N/A";

  const amount = Number(value);

  if (!Number.isFinite(amount)) return String(value);

  return `${currency} ${amount.toLocaleString(undefined, {
    maximumFractionDigits: 2
  })}`;
};

const sendEmail = async ({ to, subject, html }) => {
  try {
    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || "Recruitment System <onboarding@resend.dev>",
      to: [process.env.RESEND_TEST_EMAIL || to],
      subject,
      html
    });

    if (error) {
      console.error("Resend email error:", error);
      return { sent: false, error: error.message || "Email provider rejected the message." };
    }

    console.log("Email sent:", data.id);
    return { sent: true, error: null };
  } catch (error) {
    console.error("Email service error:", error);
    return { sent: false, error: error.message || "Unable to send email." };
  }
};

const interviewDetailsHtml = ({
  title,
  round,
  type,
  startsAt,
  endsAt,
  meetingUrl,
  location,
  instructions,
  interviewerName
}) => `
  <div style="font-family: Arial, sans-serif; line-height: 1.6;">
    <p><strong>Interview:</strong> ${escapeHtml(title)}</p>
    <p><strong>Round:</strong> ${escapeHtml(round)}</p>
    <p><strong>Type:</strong> ${escapeHtml(type)}</p>
    <p><strong>Date and time:</strong> ${escapeHtml(formatWhen(startsAt))} - ${escapeHtml(formatWhen(endsAt))}</p>
    <p><strong>Interviewer:</strong> ${escapeHtml(interviewerName)}</p>
    ${
      type === "ONLINE"
        ? `<p><strong>Meeting link:</strong> <a href="${escapeHtml(meetingUrl)}">${escapeHtml(meetingUrl)}</a></p>`
        : `<p><strong>Location:</strong> ${escapeHtml(location)}</p>`
    }
    ${
      instructions
        ? `<p><strong>Instructions:</strong><br>${escapeHtml(instructions).replace(/\n/g, "<br>")}</p>`
        : ""
    }
  </div>
`;

export const sendApplicationConfirmation = async ({
  candidateName,
  candidateEmail,
  jobTitle
}) => {
  const result = await sendEmail({
    to: candidateEmail,
    subject: "Application Submitted Successfully",
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(candidateName)},</h2>
        <p>Your application for <strong>${escapeHtml(jobTitle)}</strong>
        has been submitted successfully.</p>
        <p>Thank you for applying!</p>
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result.sent;
};

export const sendInterviewInvitation = async (details) => {
  const result = await sendEmail({
    to: details.candidateEmail,
    subject: `Interview invitation: ${details.title}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>You have been invited to an interview for <strong>${escapeHtml(details.jobTitle)}</strong>.</p>
        ${interviewDetailsHtml(details)}
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendInterviewUpdate = async (details) => {
  const result = await sendEmail({
    to: details.candidateEmail,
    subject: `Interview details updated: ${details.title}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>Your interview details for <strong>${escapeHtml(details.jobTitle)}</strong> have been updated.</p>
        ${interviewDetailsHtml(details)}
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendInterviewCancellation = async (details) => {
  const result = await sendEmail({
    to: details.candidateEmail,
    subject: `Interview cancelled: ${details.title}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>Your interview for <strong>${escapeHtml(details.jobTitle)}</strong> has been cancelled.</p>
        <p><strong>Originally scheduled:</strong> ${escapeHtml(formatWhen(details.startsAt))}</p>
        ${
          details.reason
            ? `<p><strong>Reason:</strong> ${escapeHtml(details.reason)}</p>`
            : ""
        }
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendInterviewResult = async (details) => {
  const result = await sendEmail({
    to: details.candidateEmail,
    subject: `Interview result: ${details.title}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>Your interview for <strong>${escapeHtml(details.jobTitle)}</strong> has been completed.</p>
        <p><strong>Result:</strong> ${escapeHtml(details.result)}</p>
        ${
          details.feedback
            ? `<p><strong>Feedback:</strong><br>${escapeHtml(details.feedback).replace(/\n/g, "<br>")}</p>`
            : ""
        }
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

const offerDetailsHtml = (details) => `
  <div style="font-family: Arial, sans-serif; line-height: 1.6;">
    <p><strong>Position:</strong> ${escapeHtml(details.jobTitle)}</p>
    <p><strong>Salary:</strong> ${escapeHtml(formatMoney(details.salary ?? details.offeredSalary, details.currency))}</p>
    <p><strong>Employment type:</strong> ${escapeHtml(details.employmentType)}</p>
    <p><strong>Joining date:</strong> ${escapeHtml(formatWhen(details.joiningDate))}</p>
    <p><strong>Offer valid until:</strong> ${escapeHtml(formatWhen(details.expiryDate))}</p>
    ${
      details.benefits
        ? `<p><strong>Benefits:</strong><br>${escapeHtml(details.benefits).replace(/\n/g, "<br>")}</p>`
        : ""
    }
    ${
      details.offerLetterUrl
        ? `<p><strong>Offer letter:</strong> <a href="${escapeHtml(details.offerLetterUrl)}">View or download the offer document</a></p>`
        : ""
    }
    ${
      details.message
        ? `<p><strong>Message:</strong><br>${escapeHtml(details.message).replace(/\n/g, "<br>")}</p>`
        : ""
    }
    ${
      details.dashboardUrl
        ? `<p><a href="${escapeHtml(details.dashboardUrl)}">View and respond to your offer in your dashboard</a></p>`
        : ""
    }
  </div>
`;

export const sendOfferNotification = async (details) => {
  const isReminder = details.notificationType === "RESEND";

  const result = await sendEmail({
    to: details.candidateEmail,
    subject: isReminder
      ? `Reminder: your offer for ${details.jobTitle}`
      : `Offer received: ${details.jobTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>${
          isReminder
            ? `This is a reminder about your offer for <strong>${escapeHtml(details.jobTitle)}</strong>.`
            : `Congratulations! You have received an offer for <strong>${escapeHtml(details.jobTitle)}</strong>.`
        }</p>
        ${offerDetailsHtml(details)}
        <p>Please review the offer and respond before the expiry date.</p>
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendOfferUpdate = async (details) => {
  const result = await sendEmail({
    to: details.candidateEmail,
    subject: `Offer details updated: ${details.jobTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>The details of your offer for <strong>${escapeHtml(details.jobTitle)}</strong> have been revised.</p>
        ${offerDetailsHtml(details)}
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendOfferResponseConfirmation = async (details) => {
  const accepted = details.status === "ACCEPTED";

  const result = await sendEmail({
    to: details.candidateEmail,
    subject: accepted
      ? `Offer accepted: ${details.jobTitle}`
      : `Offer declined: ${details.jobTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>You have ${
          accepted ? "accepted" : "declined"
        } the offer for <strong>${escapeHtml(details.jobTitle)}</strong>.</p>
        <p><strong>Current status:</strong> ${escapeHtml(details.status)}</p>
        ${
          accepted
            ? `<p><strong>Joining date:</strong> ${escapeHtml(formatWhen(details.joiningDate))}</p>`
            : ""
        }
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendOfferWithdrawal = async (details) => {
  const result = await sendEmail({
    to: details.candidateEmail,
    subject: `Offer withdrawn: ${details.jobTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>The offer for <strong>${escapeHtml(details.jobTitle)}</strong> has been withdrawn.</p>
        ${
          details.reason
            ? `<p><strong>Reason:</strong> ${escapeHtml(details.reason)}</p>`
            : ""
        }
        <p>Please contact the HR team if you have any questions.</p>
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendOfferResponseHRNotification = async (details) => {
  const accepted = details.status === "ACCEPTED";

  const result = await sendEmail({
    to: details.hrEmail,
    subject: `Offer ${accepted ? "accepted" : "declined"}: ${details.candidateName}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.hrName || "HR Team")},</h2>
        <p><strong>${escapeHtml(details.candidateName)}</strong> has ${
          accepted ? "accepted" : "declined"
        } the offer for <strong>${escapeHtml(details.jobTitle)}</strong>.</p>
        ${
          details.reason
            ? `<p><strong>Candidate response:</strong><br>${escapeHtml(details.reason)}</p>`
            : ""
        }
        <p><strong>Responded at:</strong> ${escapeHtml(formatWhen(details.respondedAt))}</p>
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

const onboardingDetailsHtml = (details) => `
  <div style="font-family: Arial, sans-serif; line-height: 1.6;">
    <p><strong>Employee:</strong> ${escapeHtml(details.candidateName)}</p>
    <p><strong>Employee code:</strong> ${escapeHtml(details.employeeCode)}</p>
    <p><strong>Position:</strong> ${escapeHtml(details.jobTitle)}</p>
    <p><strong>Joining date:</strong> ${escapeHtml(formatWhen(details.joiningDate))}</p>
    ${
      details.dashboardUrl
        ? `<p><a href="${escapeHtml(details.dashboardUrl)}">Open your onboarding checklist</a></p>`
        : ""
    }
  </div>
`;

export const sendOnboardingInitiated = async (details) => {
  const result = await sendEmail({
    to: details.candidateEmail,
    subject: `Onboarding started: ${details.jobTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>Your onboarding for <strong>${escapeHtml(details.jobTitle)}</strong> has been initiated.</p>
        ${onboardingDetailsHtml(details)}
        <p>Please sign in and submit the required documents.</p>
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendOnboardingHRNotification = async (details) => {
  const result = await sendEmail({
    to: details.hrEmail,
    subject: `Onboarding initiated: ${details.candidateName}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.hrName || "HR Team")},</h2>
        <p><strong>${escapeHtml(details.candidateName)}</strong> has started onboarding for <strong>${escapeHtml(details.jobTitle)}</strong>.</p>
        ${onboardingDetailsHtml(details)}
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendOnboardingDocumentReview = async (details) => {
  const verified = details.status === "VERIFIED";

  const result = await sendEmail({
    to: details.candidateEmail,
    subject: `Onboarding document ${verified ? "verified" : "needs attention"}: ${details.documentName}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>Your document <strong>${escapeHtml(details.documentName)}</strong> was ${
          verified ? "verified" : "rejected"
        }.</p>
        ${
          details.remarks
            ? `<p><strong>Review note:</strong><br>${escapeHtml(details.remarks).replace(/\n/g, "<br>")}</p>`
            : ""
        }
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendOnboardingCompleted = async (details) => {
  const result = await sendEmail({
    to: details.candidateEmail,
    subject: `Onboarding completed: ${details.jobTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Hello ${escapeHtml(details.candidateName)},</h2>
        <p>Your onboarding for <strong>${escapeHtml(details.jobTitle)}</strong> is complete.</p>
        ${onboardingDetailsHtml(details)}
        <p>Welcome to the team!</p>
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendRegistrationConfirmation = async ({
  candidateName,
  candidateEmail
}) => {
  const result = await sendEmail({
    to: candidateEmail,
    subject: "Welcome to the Recruitment Portal",
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Hello ${escapeHtml(candidateName)},</h2>
        <p>Your candidate account has been created successfully.</p>
        <p>You can now sign in to apply for jobs and track your applications.</p>
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};

export const sendPasswordReset = async ({
  candidateName,
  candidateEmail,
  resetUrl,
  expiresIn
}) => {
  const result = await sendEmail({
    to: candidateEmail,
    subject: "Reset your Recruitment Portal password",
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Hello ${escapeHtml(candidateName)},</h2>
        <p>We received a request to reset your password.</p>
        <p><a href="${escapeHtml(resetUrl)}">Reset your password</a></p>
        <p>This link expires in ${escapeHtml(expiresIn)}. If you did not request it, you can ignore this email.</p>
        <p>Regards,<br>Recruitment Management System</p>
      </div>
    `
  });

  return result;
};
