
import { prisma } from "../config/database.js";
import { notifyApplicationStatus } from "../services/notificationService.js";

const applicationStatuses = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
  "WITHDRAWN"
];

const applicationDetails = {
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
  },
  hrNotes: {
    include: {
      author: {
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

// HR: Get all applications, optionally filtered by status
export const getAllApplications = async (req, res) => {
  try {
    const { status } = req.query;

    if (status && !applicationStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status."
      });
    }

    const applications = await prisma.application.findMany({
      where: status ? { status } : {},
      include: applicationDetails,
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
    console.error("Get all applications error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve applications."
    });
  }
};

// HR: Get one application by ID
export const getApplicationById = async (req, res) => {
  try {
    const { id } = req.params;

    const application = await prisma.application.findUnique({
      where: { id },
      include: applicationDetails
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    return res.status(200).json({
      success: true,
      application
    });
  } catch (error) {
    console.error("Get application details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve application details."
    });
  }
};

// HR: Update application status
export const updateApplicationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "UNDER_REVIEW",
      "SHORTLISTED",
      "INTERVIEW",
      "SELECTED",
      "REJECTED"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status."
      });
    }

    const application = await prisma.application.findUnique({
      where: { id },
      include: {
        jobVacancy: {
          select: {
            title: true
          }
        }
      }
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    const updatedApplication = await prisma.application.update({
      where: { id },
      data: { status }
    });

    await notifyApplicationStatus(
      updatedApplication,
      application.jobVacancy?.title
    );

    return res.status(200).json({
      success: true,
      message: `Application status updated to ${status}.`,
      application: updatedApplication
    });

  } catch (error) {
    console.error("Update application status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update application status."
    });
  }
};

// HR: Add an internal note to an application
export const addHRNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Note content is required."
      });
    }

    const existingApplication = await prisma.application.findUnique({
      where: { id }
    });

    if (!existingApplication) {
      return res.status(404).json({
        success: false,
        message: "Application not found."
      });
    }

    const note = await prisma.hRNote.create({
      data: {
        content: content.trim(),
        applicationId: id,
        authorId: req.user.id
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return res.status(201).json({
      success: true,
      message: "HR note added successfully.",
      note
    });
  } catch (error) {
    console.error("Add HR note error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add HR note."
    });
  }
};
