
import "dotenv/config";
import express from "express";
import cors from "cors";

import { createRouteHandler } from "uploadthing/express";
import { uploadRouter } from "./utils/uploadthing.js";
import { prisma } from "./config/database.js";
import authRoutes from "./routes/authRoutes.js";
import departmentRoutes from "./routes/departmentRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import hrApplicationRoutes from "./routes/hrApplicationRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import interviewerRoutes from "./routes/interviewerRoutes.js";
import offerRoutes from "./routes/offerRoutes.js";
import candidateOfferRoutes from "./routes/candidateOfferRoutes.js";
import candidateInterviewRoutes from "./routes/candidateInterviewRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import hrNotificationRoutes from "./routes/hrNotificationRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import adminOnboardingRoutes from "./routes/adminOnboardingRoutes.js";
import candidateOnboardingRoutes from "./routes/candidateOnboardingRoutes.js";


import vacancyRoutes, {
  adminVacancyRouter
} from "./routes/vacancyRoutes.js";

const app = express();

const allowedOrigins = [
  ...(process.env.FRONTEND_URL || "").split(","),
  "http://localhost:5173",
  "http://127.0.0.1:5173"
]
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true
  })
);
app.use(express.json());

// Welcome endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Recruitment Management System API is running."
  });
});

app.use(
  "/api/uploadthing",
  createRouteHandler({
    router: uploadRouter
  })
);

// Database health check
app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).json({
      success: true,
      message: "Backend and database are connected successfully.",
      database: "Connected"
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    return res.status(500).json({
      success: false,
      message: "Database connection failed.",
      database: "Disconnected"
    });
  }
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Department routes
app.use("/api/departments", departmentRoutes);

// Public vacancy routes
app.use("/api/vacancies", vacancyRoutes);

// HR protected vacancy routes
app.use("/api/admin/vacancies", adminVacancyRouter);

// Candidate application routes
app.use("/api/applications", applicationRoutes);

app.use("/api/admin/applications", hrApplicationRoutes);

app.use("/api/admin/interviews", interviewRoutes);
app.use("/api/admin/interviewers", interviewerRoutes);

app.use("/api/admin/offers", offerRoutes);
app.use("/api/admin/analytics", analyticsRoutes);
app.use("/api/offers", candidateOfferRoutes);
app.use("/api/candidate/offers", candidateOfferRoutes);
app.use("/api/candidate/interviews", candidateInterviewRoutes);
app.use("/api/interviews/my", candidateInterviewRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/hr/notifications", hrNotificationRoutes);
app.use("/api/admin/onboarding", adminOnboardingRoutes);
app.use("/api/hr/onboarding", adminOnboardingRoutes);
app.use("/api/onboarding", candidateOnboardingRoutes);
app.use("/api/candidate/onboarding", candidateOnboardingRoutes);

// app.use("/api/hr/applications", hrApplicationRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
