import express from "express";

import {
  addTask,
  completeOnboarding,
  getDocumentUrl,
  getEligibleCandidates,
  getOnboardingById,
  getOnboardings,
  initiateOnboarding,
  updateJoiningDate,
  updateOnboardingStatus,
  updateTask,
  verifyDocument
} from "../controllers/onboardingController.js";
import {
  authorize,
  protect
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("HR_ADMIN"));

router.get("/eligible-candidates", getEligibleCandidates);
router.get("/documents/:documentId/url", getDocumentUrl);
router.patch("/documents/:documentId/verify", verifyDocument);
router.patch("/tasks/:taskId", updateTask);
router.get("/", getOnboardings);
router.post("/initiate", initiateOnboarding);
router.get("/:id", getOnboardingById);
router.patch("/:id/status", updateOnboardingStatus);
router.patch("/:id/joining-date", updateJoiningDate);
router.post("/:id/tasks", addTask);
router.post("/:id/complete", completeOnboarding);

export default router;
