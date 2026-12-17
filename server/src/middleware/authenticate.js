
import jwt from "jsonwebtoken";
import User from "../modules/users/user.model.js";

export const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please login first"
      });
    }

    let decoded;

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session"
      });
    }

    const user = await User.findById(decoded.userId).select(
      "_id role isActive approvalStatus rejectionReason"
    );

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Your account is unavailable. Please contact support."
      });
    }

    const approvalStatus = user.approvalStatus || "approved";

    if (user.role !== "admin" && approvalStatus !== "approved") {
      return res.status(403).json({
        success: false,
        approvalStatus,
        message:
          approvalStatus === "pending"
            ? "Your account is waiting for admin approval."
            : `Your account was rejected. ${
                user.rejectionReason || "Please contact the administrator."
              }`
      });
    }

    req.user = {
      userId: user._id.toString(),
      role: user.role
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed. Please try again."
    });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission"
      });
    }

    next();
  };
};
