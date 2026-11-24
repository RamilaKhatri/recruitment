
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendApplicationConfirmation = async ({
  candidateName,
  candidateEmail,
  jobTitle
}) => {
  try {
    const { data, error } = await resend.emails.send({
      from: "Recruitment System <onboarding@resend.dev>",
      to: [
  process.env.RESEND_TEST_EMAIL || candidateEmail
],
      subject: "Application Submitted Successfully",
      html: `
        <div style="font-family: Arial, sans-serif;">
          <h2>Hello ${candidateName},</h2>
          <p>Your application for <strong>${jobTitle}</strong>
          has been submitted successfully.</p>
          <p>Thank you for applying!</p>
          <p>Regards,<br>Recruitment Management System</p>
        </div>
      `
    });

    if (error) {
      console.error("Resend email error:", error);
      return false;
    }

    console.log("Confirmation email sent:", data.id);
    return true;

  } catch (error) {
    console.error("Email service error:", error);
    return false;
  }
};
