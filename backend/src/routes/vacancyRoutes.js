
import express from "express";

import {
  getPublicVacancies,
  getPublicVacancyById,
  getAllVacancies,
  createVacancy,
  updateVacancy,
  updateVacancyStatus
} from "../controllers/vacancyController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getPublicVacancies);
router.get("/:id", getPublicVacancyById);

// Admin routes are registered separately in server.js
export const adminVacancyRouter = express.Router();

adminVacancyRouter.use(protect, authorize("HR_ADMIN"));

adminVacancyRouter.get("/", getAllVacancies);
adminVacancyRouter.post("/", createVacancy);
adminVacancyRouter.put("/:id", updateVacancy);
adminVacancyRouter.patch("/:id/status", updateVacancyStatus);

export default router;
