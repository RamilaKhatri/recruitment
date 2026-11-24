
import { prisma } from "../config/database.js";

const employmentTypes = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "TEMPORARY"
];

const jobStatuses = ["DRAFT", "PUBLISHED", "CLOSED"];

// GET /api/vacancies
// Public: View and filter published jobs
export const getPublicVacancies = async (req, res) => {
  try {
    const {
      search,
      department,
      location,
      employmentType
    } = req.query;

    const where = {
      status: "PUBLISHED",
      AND: [
        {
          OR: [
            { deadline: null },
            { deadline: { gte: new Date() } }
          ]
        }
      ]
    };

    if (search) {
      where.AND.push({
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } }
        ]
      });
    }

    if (department) {
      where.department = {
        name: {
          equals: department,
          mode: "insensitive"
        }
      };
    }

    if (location) {
      where.location = {
        contains: location,
        mode: "insensitive"
      };
    }

    if (employmentType) {
      if (!employmentTypes.includes(employmentType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid employment type."
        });
      }

      where.employmentType = employmentType;
    }

    const vacancies = await prisma.jobVacancy.findMany({
      where,
      include: {
        department: true
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      success: true,
      count: vacancies.length,
      vacancies
    });

  } catch (error) {
    console.error("Get public vacancies error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve job vacancies."
    });
  }
};

// GET /api/vacancies/:id
// Public: View one published job
export const getPublicVacancyById = async (req, res) => {
  try {
    const { id } = req.params;

    const vacancy = await prisma.jobVacancy.findFirst({
      where: {
        id,
        status: "PUBLISHED",
        OR: [
          { deadline: null },
          { deadline: { gte: new Date() } }
        ]
      },
      include: {
        department: true
      }
    });

    if (!vacancy) {
      return res.status(404).json({
        success: false,
        message: "Job vacancy not found or no longer available."
      });
    }

    return res.status(200).json({
      success: true,
      vacancy
    });

  } catch (error) {
    console.error("Get vacancy details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve job details."
    });
  }
};

// GET /api/admin/vacancies
// HR only: View all vacancies
export const getAllVacancies = async (req, res) => {
  try {
    const vacancies = await prisma.jobVacancy.findMany({
      include: {
        department: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        _count: {
          select: {
            applications: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      success: true,
      count: vacancies.length,
      vacancies
    });

  } catch (error) {
    console.error("Get all vacancies error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve vacancies."
    });
  }
};

// POST /api/admin/vacancies
// HR only: Create a vacancy
export const createVacancy = async (req, res) => {
  try {
    const {
      title,
      description,
      responsibilities,
      qualifications,
      location,
      employmentType,
      salaryRange,
      deadline,
      departmentId,
      status
    } = req.body;

    if (
      !title?.trim() ||
      !description?.trim() ||
      !location?.trim() ||
      !departmentId ||
      !employmentType
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, description, location, department and employment type are required."
      });
    }

    if (!employmentTypes.includes(employmentType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employment type."
      });
    }

    const jobStatus = status || "DRAFT";

    if (!jobStatuses.includes(jobStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job status."
      });
    }

    if (deadline) {
      const parsedDeadline = new Date(deadline);

      if (Number.isNaN(parsedDeadline.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid deadline."
        });
      }

      if (parsedDeadline <= new Date()) {
        return res.status(400).json({
          success: false,
          message: "Deadline must be in the future."
        });
      }
    }

    const department = await prisma.department.findUnique({
      where: { id: departmentId }
    });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found."
      });
    }

    const vacancy = await prisma.jobVacancy.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        responsibilities: responsibilities?.trim() || null,
        qualifications: qualifications?.trim() || null,
        location: location.trim(),
        employmentType,
        salaryRange: salaryRange?.trim() || null,
        deadline: deadline ? new Date(deadline) : null,
        status: jobStatus,
        departmentId,
        createdById: req.user.id
      },
      include: {
        department: true
      }
    });

    return res.status(201).json({
      success: true,
      message: "Job vacancy created successfully.",
      vacancy
    });

  } catch (error) {
    console.error("Create vacancy error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create job vacancy."
    });
  }
};

// PUT /api/admin/vacancies/:id
// HR only: Update a vacancy
export const updateVacancy = async (req, res) => {
  try {
    const { id } = req.params;

    const existingVacancy = await prisma.jobVacancy.findUnique({
      where: { id }
    });

    if (!existingVacancy) {
      return res.status(404).json({
        success: false,
        message: "Job vacancy not found."
      });
    }

    const {
      title,
      description,
      responsibilities,
      qualifications,
      location,
      employmentType,
      salaryRange,
      deadline,
      departmentId,
      status
    } = req.body;

    if (title !== undefined && (typeof title !== "string" || !title.trim())) {
      return res.status(400).json({
        success: false,
        message: "Title cannot be empty."
      });
    }

    if (description !== undefined && (typeof description !== "string" || !description.trim())) {
      return res.status(400).json({
        success: false,
        message: "Description cannot be empty."
      });
    }

    if (location !== undefined && (typeof location !== "string" || !location.trim())) {
      return res.status(400).json({
        success: false,
        message: "Location cannot be empty."
      });
    }

    if (
      employmentType !== undefined &&
      !employmentTypes.includes(employmentType)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid employment type."
      });
    }

    if (status !== undefined && !jobStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job status."
      });
    }

    let parsedDeadline = existingVacancy.deadline;

    if (deadline !== undefined) {
      if (deadline === null || deadline === "") {
        parsedDeadline = null;
      } else {
        parsedDeadline = new Date(deadline);

        if (
          Number.isNaN(parsedDeadline.getTime()) ||
          parsedDeadline <= new Date()
        ) {
          return res.status(400).json({
            success: false,
            message: "Deadline must be a valid future date."
          });
        }
      }
    }

    if (departmentId !== undefined) {
      const department = await prisma.department.findUnique({
        where: { id: departmentId }
      });

      if (!department) {
        return res.status(404).json({
          success: false,
          message: "Department not found."
        });
      }
    }

    const vacancy = await prisma.jobVacancy.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && { description: description.trim() }),
        ...(responsibilities !== undefined && {
          responsibilities: responsibilities?.trim() || null
        }),
        ...(qualifications !== undefined && {
          qualifications: qualifications?.trim() || null
        }),
        ...(location !== undefined && { location: location.trim() }),
        ...(employmentType !== undefined && { employmentType }),
        ...(salaryRange !== undefined && {
          salaryRange: salaryRange?.trim() || null
        }),
        ...(deadline !== undefined && { deadline: parsedDeadline }),
        ...(departmentId !== undefined && { departmentId }),
        ...(status !== undefined && { status })
      },
      include: {
        department: true
      }
    });

    return res.status(200).json({
      success: true,
      message: "Job vacancy updated successfully.",
      vacancy
    });

  } catch (error) {
    console.error("Update vacancy error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update job vacancy."
    });
  }
};

// PATCH /api/admin/vacancies/:id/status
// HR only: Change vacancy status
export const updateVacancyStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!jobStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job status."
      });
    }

    const existingVacancy = await prisma.jobVacancy.findUnique({
      where: { id }
    });

    if (!existingVacancy) {
      return res.status(404).json({
        success: false,
        message: "Job vacancy not found."
      });
    }

    if (
      status === "PUBLISHED" &&
      existingVacancy.deadline &&
      existingVacancy.deadline <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Cannot publish a vacancy with a past deadline."
      });
    }

    const vacancy = await prisma.jobVacancy.update({
      where: { id },
      data: { status },
      include: {
        department: true
      }
    });

    return res.status(200).json({
      success: true,
      message: `Job vacancy ${status.toLowerCase()} successfully.`,
      vacancy
    });

  } catch (error) {
    console.error("Update vacancy status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update vacancy status."
    });
  }
};
