
import { prisma } from "../config/database.js";

// GET /api/departments
// Public: Get all departments
export const getDepartments = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");

    const departments = await prisma.department.findMany({
      orderBy: {
        name: "asc"
      },
      include: {
        _count: {
          select: {
            jobs: true
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      count: departments.length,
      departments
    });

  } catch (error) {
    console.error("Get departments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve departments."
    });
  }
};

// POST /api/departments
// HR only: Create a department
export const createDepartment = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Department name is required."
      });
    }

    const departmentName = name.trim();

    const existingDepartment = await prisma.department.findUnique({
      where: {
        name: departmentName
      }
    });

    if (existingDepartment) {
      return res.status(409).json({
        success: false,
        message: "This department already exists."
      });
    }

    const department = await prisma.department.create({
      data: {
        name: departmentName
      }
    });

    return res.status(201).json({
      success: true,
      message: "Department created successfully.",
      department
    });

  } catch (error) {
    console.error("Create department error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "This department already exists."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create department."
    });
  }
};

// PUT /api/departments/:id
// HR only: Rename a department
export const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Department name is required."
      });
    }

    const departmentName = name.trim();

    const duplicateDepartment = await prisma.department.findFirst({
      where: {
        name: departmentName,
        id: { not: id }
      }
    });

    if (duplicateDepartment) {
      return res.status(409).json({
        success: false,
        message: "This department already exists."
      });
    }

    const department = await prisma.department.update({
      where: { id },
      data: { name: departmentName },
      include: {
        _count: {
          select: {
            jobs: true
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      message: "Department updated successfully.",
      department
    });

  } catch (error) {
    console.error("Update department error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "This department already exists."
      });
    }

    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Department not found."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update department."
    });
  }
};

// DELETE /api/departments/:id
// HR only: Delete a department when it has no vacancies
export const deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string" || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: "Department ID is required."
      });
    }

    const departmentId = id.trim();

    const department = await prisma.department.findUnique({
      where: { id: departmentId },
      include: {
        _count: {
          select: {
            jobs: true
          }
        }
      }
    });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found."
      });
    }

    if (department._count.jobs > 0) {
      const jobLabel = department._count.jobs === 1 ? "vacancy" : "vacancies";

      return res.status(409).json({
        success: false,
        message: `This department has ${department._count.jobs} ${jobLabel} and cannot be deleted.`
      });
    }

    await prisma.department.delete({
      where: { id: departmentId }
    });

    return res.status(200).json({
      success: true,
      message: "Department deleted successfully.",
      deletedId: departmentId,
      deletedDepartment: {
        id: departmentId,
        name: department.name
      }
    });

  } catch (error) {
    console.error("Delete department error:", error);

    if (error.code === "P2003" || error.code === "P2014") {
      return res.status(409).json({
        success: false,
        message: "Department is still linked to vacancies and cannot be deleted."
      });
    }

    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Department not found."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to delete department."
    });
  }
};
