import express from "express";

import { getMyInterviews } from "../controllers/interviewController.js";
import {
  authorize,
  protect
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("CANDIDATE"));

router.get("/", getMyInterviews);

export default router;
