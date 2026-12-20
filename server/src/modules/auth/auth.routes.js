
import { Router } from "express";
import rateLimit from "express-rate-limit";

import User from "../users/user.model.js";
import {
  registerUser,
  loginUser,
} from "./auth.controller.js";
import {
  authenticate,
  authorize,
} from "../../middleware/authenticate.js";

const router = Router();

// Login rate limiter
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
});

// Registration rate limiter
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts. Please try again later.",
  },
});

router.post("/register", registerLimiter, registerUser);
router.post("/login", loginLimiter, loginUser);

// Logout
router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });

  return res.json({
    success: true,
    message: "Logout successful",
  });
});

// Current authenticated user
router.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select(
      "_id name email role approvalStatus isActive"
    );

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "User session is invalid",
      });
    }

    return res.json({
      success: true,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus || "approved",
      },
    });
  } catch (error) {
    next(error);
  }
});

// Role-based access
router.get(
  "/student-only",
  authenticate,
  authorize("student"),
  (req, res) => {
    res.json({
      success: true,
      message: "Student access granted",
    });
  }
);

router.get(
  "/teacher-only",
  authenticate,
  authorize("teacher"),
  (req, res) => {
    res.json({
      success: true,
      message: "Teacher access granted",
    });
  }
);

router.get(
  "/admin-only",
  authenticate,
  authorize("admin"),
  (req, res) => {
    res.json({
      success: true,
      message: "Admin access granted",
    });
  }
);

export default router;
