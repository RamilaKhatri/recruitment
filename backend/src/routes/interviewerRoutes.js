
import express from "express";

import {
  getInterviewers
} from "../controllers/interviewController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("HR_ADMIN"));

router.get("/", getInterviewers);

export default router;
