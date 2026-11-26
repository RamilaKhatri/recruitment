
import express from "express";

import {
  forgotPassword,
  getMyProfile,
  loginUser,
  logoutUser,
  refreshSession,
  registerCandidate,
  resetPassword
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerCandidate);
router.post("/login", loginUser);
router.post("/refresh", refreshSession);
router.post("/logout", logoutUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/me", protect, getMyProfile);

export default router;
