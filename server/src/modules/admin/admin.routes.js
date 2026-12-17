
import { Router } from "express";
import mongoose from "mongoose";

import User from "../users/user.model.js";
import { authenticate, authorize } from "../../middleware/authenticate.js";

const router = Router();

router.use(authenticate, authorize("admin"));

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const userRoles = ["student", "teacher"];

// ============================================
// DASHBOARD OVERVIEW
// ============================================

router.get("/overview", async (req, res, next) => {
  try {
    const userFilter = {
      role: { $in: userRoles },
    };

    const [
      totalUsers,
      students,
      teachers,
      pending,
      approved,
      rejected,
      activeUsers,
      inactiveUsers,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments(userFilter),
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "teacher" }),
      User.countDocuments({
        ...userFilter,
        approvalStatus: "pending",
      }),
      User.countDocuments({
        ...userFilter,
        $or: [
          { approvalStatus: "approved" },
          { approvalStatus: { $exists: false } },
        ],
      }),
      User.countDocuments({
        ...userFilter,
        approvalStatus: "rejected",
      }),
      User.countDocuments({
        ...userFilter,
        isActive: { $ne: false },
      }),
      User.countDocuments({
        ...userFilter,
        isActive: false,
      }),
      User.find(userFilter)
        .select("name email role approvalStatus isActive createdAt")
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    res.json({
      success: true,
      overview: {
        totalUsers,
        students,
        teachers,
        pending,
        approved,
        rejected,
        activeUsers,
        inactiveUsers,
      },
      recentUsers,
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// GET PENDING USERS
// ============================================

router.get("/pending-users", async (req, res, next) => {
  try {
    const users = await User.find({
      role: { $in: userRoles },
      approvalStatus: "pending",
    })
      .select("name email role approvalStatus createdAt")
      .sort({ createdAt: 1 })
      .lean();

    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// GET USERS WITH FILTERS AND SEARCH
// ============================================

router.get("/users", async (req, res, next) => {
  try {
    const { status, role, search, active } = req.query;

    const filter = {
      role: { $in: userRoles },
    };

    if (["pending", "approved", "rejected"].includes(status)) {
      filter.approvalStatus = status;
    }

    if (userRoles.includes(role)) {
      filter.role = role;
    }

    if (typeof search === "string" && search.trim()) {
      const regex = new RegExp(
        escapeRegex(search.trim().slice(0, 100)),
        "i"
      );

      filter.$or = [
        { name: regex },
        { email: regex },
      ];
    }

    if (active === "true") {
      filter.isActive = { $ne: false };
    } else if (active === "false") {
      filter.isActive = false;
    }

    const users = await User.find(filter)
      .select(
        "name email role approvalStatus rejectionReason approvalReviewedAt isActive isVerified avatar bio createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// GET SINGLE USER DETAILS
// ============================================

router.get("/users/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const user = await User.findOne({
      _id: id,
      role: { $in: userRoles },
    })
      .select("-password")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// ACTIVATE / DEACTIVATE USER
// ============================================

router.patch("/users/:id/status", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const user = await User.findOne({
      _id: id,
      role: { $in: userRoles },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Student or teacher account not found",
      });
    }

    if (user.isActive === isActive) {
      return res.status(409).json({
        success: false,
        message: `Account is already ${isActive ? "active" : "inactive"}`,
      });
    }

    user.isActive = isActive;
    await user.save();

    res.json({
      success: true,
      message: `Account ${isActive ? "activated" : "deactivated"} successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// APPROVE USER
// ============================================

router.patch("/users/:id/approve", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const user = await User.findOne({
      _id: id,
      role: { $in: userRoles },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Student or teacher account not found",
      });
    }

    if (user.approvalStatus === "approved") {
      return res.status(409).json({
        success: false,
        message: "This account is already approved",
      });
    }

    user.approvalStatus = "approved";
    user.approvalReviewedAt = new Date();
    user.approvalReviewedBy = req.user.userId;
    user.rejectionReason = "";

    await user.save();

    res.json({
      success: true,
      message: `${user.role} account approved successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================
// REJECT USER
// ============================================

router.patch("/users/:id/reject", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = "" } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (typeof reason !== "string" || reason.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason must be 500 characters or less",
      });
    }

    const user = await User.findOne({
      _id: id,
      role: { $in: userRoles },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Student or teacher account not found",
      });
    }

    user.approvalStatus = "rejected";
    user.approvalReviewedAt = new Date();
    user.approvalReviewedBy = req.user.userId;
    user.rejectionReason = reason.trim();

    await user.save();

    res.json({
      success: true,
      message: `${user.role} account rejected`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus,
        rejectionReason: user.rejectionReason,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
