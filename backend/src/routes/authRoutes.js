
import express from "express";

import {
  registerCandidate,
  loginUser,
  getMyProfile
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerCandidate);
router.post("/login", loginUser);
router.get("/me", protect, getMyProfile);

export default router;
