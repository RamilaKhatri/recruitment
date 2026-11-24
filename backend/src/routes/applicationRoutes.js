
import express from "express";

import {
  submitApplication,
  getMyApplications,
  withdrawApplication
} from "../controllers/applicationController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Candidate-only routes
router.use(protect, authorize("CANDIDATE"));

// Submit application
router.post("/", submitApplication);

// View my applications
router.get("/my", getMyApplications);

// Withdraw application
router.patch("/:id/withdraw", withdrawApplication);

export default router;
