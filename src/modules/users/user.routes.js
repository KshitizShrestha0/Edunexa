import { Router } from "express";
import User from "./user.model.js";
import { authenticate } from "../../middleware/authenticate.js";

const router = Router();

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        isVerified: user.isVerified,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/me", authenticate, async (req, res, next) => {
  try {
    const { name, avatar } = req.body;

    if (
      (name !== undefined &&
        (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60)) ||
      (avatar !== undefined &&
        (typeof avatar !== "string" || avatar.length > 2048))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid profile details"
      });
    }

    const updates = {};

    if (name !== undefined) updates.name = name.trim();
    if (avatar !== undefined) updates.avatar = avatar.trim();

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
