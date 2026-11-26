
import express from "express";

import {
  cancelInterview,
  completeInterview,
  createInterview,
  getInterviewById,
  getInterviewers,
  getInterviews,
  updateInterview
} from "../controllers/interviewController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("HR_ADMIN"));

router.get("/interviewers", getInterviewers);
router.get("/", getInterviews);
router.get("/:id", getInterviewById);
router.post("/", createInterview);
router.put("/:id", updateInterview);
router.patch("/:id/cancel", cancelInterview);
router.patch("/:id/complete", completeInterview);

export default router;
