
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import authRoutes from "./modules/auth/auth.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import timetableRoutes from "./modules/timetable/timetable.routes.js";
import taskRoutes from "./modules/tasks/task.routes.js";
import examRoutes from "./modules/exams/exam.routes.js";
import assignmentRoutes from "./modules/assignments/assignment.routes.js";
import noteRoutes from "./modules/notes/note.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";
import questionRoutes from "./modules/community/question.routes.js";
import answerRoutes from "./modules/community/answer.routes.js";
import portfolioRoutes from "./modules/portfolio/portfolio.routes.js";
import teacherRoutes from "./modules/teacher/teacher.routes.js";
import assignmentUploadRoutes from "./modules/assignments/upload.routes.js";
import aiRoutes from "./modules/ai/ai.routes.js";
import feeRoutes from "./modules/fees/fee.routes.js";
import messageRoutes from "./modules/messages/message.routes.js";

import {
  generateCsrfToken,
  doubleCsrfProtection
} from "./middleware/csrf.js";

const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));

app.use(express.json({ limit: "60kb" }));
app.use(cookieParser());

// Health routes
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to Edunexa API"
  });
});

app.get("/api/v1/health", (req, res) => {
  res.json({
    success: true,
    message: "Edunexa server is running"
  });
});

// Generate CSRF token
app.get("/api/v1/auth/csrf-token", (req, res) => {
  const csrfToken = generateCsrfToken(req, res);

  res.json({
    success: true,
    csrfToken
  });
});

// CSRF protection
app.use(doubleCsrfProtection);

// API routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/timetable", timetableRoutes);
app.use("/api/v1/tasks", taskRoutes);
app.use("/api/v1/exams", examRoutes);
app.use("/api/v1/assignments", assignmentRoutes);
app.use("/api/v1/notes", noteRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/community", answerRoutes);
app.use("/api/v1/community/questions", questionRoutes);
app.use("/api/v1/portfolio", portfolioRoutes);
app.use("/api/v1/teacher", teacherRoutes);
app.use("/api/v1/assignments/upload", assignmentUploadRoutes);
app.use("/api/v1/ai", aiRoutes);
app.use("/api/v1/fees", feeRoutes);
app.use("/api/v1/messages", messageRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  // CSRF error
  if (
    err.code === "EBADCSRFTOKEN" ||
    err.message === "invalid csrf token"
  ) {
    return res.status(403).json({
      success: false,
      message: "Invalid CSRF token"
    });
  }

  // Multer file upload errors
  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "You can upload a maximum of 5 files."
      });
    }

    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "Each file must be 10 MB or smaller."
      });
    }

    return res.status(400).json({
      success: false,
      message: "File upload validation failed."
    });
  }

  // File type validation errors
  if (
    err.message === "Only PDF, JPG, PNG and WEBP files are allowed." ||
    err.message === "Unsupported file MIME type."
  ) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  console.error(err);

  return res.status(err.status || 500).json({
    success: false,
    message: err.status ? err.message : "Internal server error"
  });
});

export default app;
