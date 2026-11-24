
import express from "express";

import {
  getAllApplications,
  getApplicationById,
  updateApplicationStatus,
  addHRNote
} from "../controllers/hrApplicationController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Only authenticated HR administrators
router.use(protect, authorize("HR_ADMIN"));

// View all applications and filter by status
router.get("/", getAllApplications);

// View one application
router.get("/:id", getApplicationById);

// Update application status
router.patch("/:id/status", updateApplicationStatus);

// Add an internal HR note
router.post("/:id/notes", addHRNote);

export default router;
