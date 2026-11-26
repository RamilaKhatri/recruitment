
import { prisma } from "../config/database.js";

import {
  sendApplicationConfirmation
} from "../services/emailService.js";
import {
  notifyApplicationStatus,
  notifyApplicationSubmitted,
  notifyHRApplicationSubmitted,
  notifyHRApplicationWithdrawn
} from "../services/notificationService.js";

// Submit a job application
export const submitApplication = async (req, res) => {
  try {
    const {
      jobVacancyId,
      resumeUrl,
      coverLetter,
      experienceLevel,
      expectedSalary
    } = req.body;

    // Validate required fields
    if (!jobVacancyId || !resumeUrl) {
      return res.status(400).json({
        success: false,
        message: "Job vacancy and resume are required."
      });
    }

    // Validate resume URL
    try {
      const url = new URL(resumeUrl);

      if (url.protocol !== "https:") {
        throw new Error("Invalid resume URL");
      }
    } catch {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid HTTPS resume URL."
      });
    }

    // Check whether the job exists and is published
    const vacancy = await prisma.jobVacancy.findFirst({
      where: {
        id: jobVacancyId,
        status: "PUBLISHED",
        OR: [
          { deadline: null },
          { deadline: { gte: new Date() } }
        ]
      }
    });

    if (!vacancy) {
      return res.status(404).json({
        success: false,
        message: "Job vacancy not found or no longer available."
      });
    }

    // Validate expected salary
    let salary = null;

    if (expectedSalary !== undefined && expectedSalary !== null && expectedSalary !== "") {
      salary = Number(expectedSalary);

      if (!Number.isFinite(salary) || salary < 0) {
        return res.status(400).json({
          success: false,
          message: "Expected salary must be a valid non-negative number."
        });
      }
    }

    const candidate = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { name: true, email: true }
    });

    // Create application
    const application = await prisma.application.create({
      data: {
        candidateId: req.user.id,
        jobVacancyId,
        resumeUrl,
        coverLetter: coverLetter?.trim() || null,
        experienceLevel: experienceLevel?.trim() || null,
        expectedSalary: salary
      },
      include: {
        jobVacancy: {
          include: {
            department: true
          }
        }
      }
    });

    await notifyApplicationSubmitted(application);

    try {
      await notifyHRApplicationSubmitted(application, candidate, vacancy.title);
    } catch (error) {
      console.error("HR application notification error:", error.message);
    }

    // Send confirmation email after successful application
    const emailSent = await sendApplicationConfirmation({
      candidateName: candidate?.name || req.user.name || "Candidate",
      candidateEmail: candidate?.email || req.user.email,
      jobTitle: vacancy.title
    });

    return res.status(201).json({
      success: true,
      message: "Job application submitted successfully.",
      emailSent,
      application
    });

  } catch (error) {
    console.error("Submit application error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this job."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to submit job application."
    });
  }
};

// Get applications belonging to logged-in candidate
export const getMyApplications = async (req, res) => {
  try {
    const applications = await prisma.application.findMany({
      where: {
        candidateId: req.user.id
      },
      include: {
        jobVacancy: {
          include: {
            department: true
          }
        }
      },
      orderBy: {
        submittedAt: "desc"
      }
    });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications
    });

  } catch (error) {
    console.error("Get applications error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve applications."
    });
  }
};




// Candidate: Withdraw own application
export const withdrawApplication = async (req, res) => {
  try {
    const { id } = req.params;

    // Find application
    const application = await prisma.application.findUnique({
      where: { id },
      include: { jobVacancy: true }
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    // Ensure candidate owns this application
    if (application.candidateId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot withdraw another candidate's application."
      });
    }

    // Only allow withdrawal before interview
    const allowedStatuses = [
      "SUBMITTED",
      "UNDER_REVIEW",
      "SHORTLISTED"
    ];

    if (!allowedStatuses.includes(application.status)) {
      return res.status(400).json({
        success: false,
        message: "This application can no longer be withdrawn."
      });
    }

    const candidate = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { name: true }
    });

    // Update application status
    const updatedApplication = await prisma.application.update({
      where: { id },
      data: {
        status: "WITHDRAWN"
      }
    });

    await notifyApplicationStatus(updatedApplication);

    try {
      await notifyHRApplicationWithdrawn(
        updatedApplication,
        candidate,
        application.jobVacancy?.title
      );
    } catch (error) {
      console.error("HR withdrawal notification error:", error.message);
    }

    return res.status(200).json({
      success: true,
      message: "Application withdrawn successfully.",
      application: updatedApplication
    });

  } catch (error) {
    console.error("Withdraw application error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to withdraw application."
    });
  }
};
