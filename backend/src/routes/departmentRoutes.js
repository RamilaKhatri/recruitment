
import express from "express";

import {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment
} from "../controllers/departmentController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: View all departments
router.get("/", getDepartments);

// HR only: Create department
router.post(
  "/",
  protect,
  authorize("HR_ADMIN"),
  createDepartment
);

// HR only: Update department
router.put(
  "/:id",
  protect,
  authorize("HR_ADMIN"),
  updateDepartment
);

// HR only: Delete department when no vacancies reference it
router.delete(
  "/:id",
  protect,
  authorize("HR_ADMIN"),
  deleteDepartment
);

export default router;
