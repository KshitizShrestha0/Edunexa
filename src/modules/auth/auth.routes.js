import { Router } from "express";
import { registerUser, loginUser } from "./auth.controller.js";
import { authenticate, authorize } from "../../middleware/authenticate.js";

const router = Router();

router.post("/register", registerUser);
router.post("/login", loginUser);

router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
  });

  res.json({
    success: true,
    message: "Logout successful"
  });
});

router.get("/me", authenticate, (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

router.get("/student-only", authenticate, authorize("student"), (req, res) => {
  res.json({ success: true, message: "Student access granted" });
});

router.get("/teacher-only", authenticate, authorize("teacher"), (req, res) => {
  res.json({ success: true, message: "Teacher access granted" });
});

router.get("/admin-only", authenticate, authorize("admin"), (req, res) => {
  res.json({ success: true, message: "Admin access granted" });
});

export default router;
