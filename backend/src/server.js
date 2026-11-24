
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


import vacancyRoutes, {
  adminVacancyRouter
} from "./routes/vacancyRoutes.js";

const app = express();

app.use(cors());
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

// app.use("/api/hr/applications", hrApplicationRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
