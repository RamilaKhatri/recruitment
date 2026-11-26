import express from "express";

import {
  getDocumentUrl,
  getMyOnboarding,
  submitDocument
} from "../controllers/onboardingController.js";
import {
  authorize,
  protect
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("CANDIDATE"));

router.get("/me", getMyOnboarding);
router.get("/my", getMyOnboarding);
router.get("/documents/:documentId/url", getDocumentUrl);
router.post("/documents", submitDocument);

export default router;
