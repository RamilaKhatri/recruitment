import express from "express";

import {
  getOverview,
  getApplications,
  getVacancies,
  getInterviews,
  getOffers
} from "../controllers/analyticsController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("HR_ADMIN"));

router.get("/overview", getOverview);
router.get("/applications", getApplications);
router.get("/vacancies", getVacancies);
router.get("/interviews", getInterviews);
router.get("/offers", getOffers);

export default router;
