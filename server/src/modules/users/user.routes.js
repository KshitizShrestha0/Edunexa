
import { Router } from "express";
import multer from "multer";
import { Readable } from "node:stream";

import User from "./user.model.js";
import { authenticate } from "../../middleware/authenticate.js";
import cloudinary from "../../config/cloudinary.js";

const router = Router();

const profileUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG and WEBP images are allowed."));
    }

    cb(null, true);
  },
});

const uploadProfileImage = (file) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "edunexa/profiles",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);

        if (!result) {
          return reject(new Error("Image upload failed."));
        }

        resolve(result);
      }
    );

    Readable.from(file.buffer).pipe(stream);
  });
};

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  bio: user.bio || "",
  academicInfo: {
    collegeName: user.academicInfo?.collegeName || "",
    program: user.academicInfo?.program || "",
    semester: user.academicInfo?.semester || "",
    batch: user.academicInfo?.batch || "",
  },
  socialLinks: {
    github: user.socialLinks?.github || "",
    linkedin: user.socialLinks?.linkedin || "",
    website: user.socialLinks?.website || "",
  },
  skills: user.skills || [],
  projects: user.projects || [],
  achievements: user.achievements || [],
  certificates: user.certificates || [],
  isVerified: user.isVerified,
  createdAt: user.createdAt,
});

// Get users available for messaging
router.get("/directory", authenticate, async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();

    const filter = {
      _id: { $ne: req.user.userId },
      isActive: true,
      $or: [
        { role: "admin" },
        { approvalStatus: "approved" },
      ],
    };

    if (search) {
      filter.$and = [
        {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
          ],
        },
      ];
    }

    const users = await User.find(filter)
      .select("_id name email role avatar")
      .sort({ name: 1 })
      .limit(50)
      .lean();

    res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
});

// Get active teachers
router.get("/teachers", authenticate, async (req, res, next) => {
  try {
    const teachers = await User.find({
      role: "teacher",
      isActive: true,
    }).select("name email avatar");

    res.json({
      success: true,
      count: teachers.length,
      data: teachers,
    });
  } catch (error) {
    next(error);
  }
});

// Get current user's profile
router.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
});

// Update current user's profile
router.patch("/me", authenticate, async (req, res, next) => {
  try {
    const {
      name,
      avatar,
      bio,
      academicInfo,
      socialLinks,
      skills,
      projects,
      achievements,
      certificates,
    } = req.body;

    if (
      name !== undefined &&
      (typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 60)
    ) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 60 characters.",
      });
    }

    if (
      avatar !== undefined &&
      (typeof avatar !== "string" || avatar.length > 2048)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid avatar URL.",
      });
    }

    if (
      bio !== undefined &&
      (typeof bio !== "string" || bio.length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: "Bio cannot exceed 500 characters.",
      });
    }

    const allowedAcademicFields = {
      collegeName: 150,
      program: 100,
      semester: 50,
      batch: 50,
    };

    if (academicInfo !== undefined) {
      if (
        typeof academicInfo !== "object" ||
        academicInfo === null ||
        Array.isArray(academicInfo)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid academic information.",
        });
      }

      for (const [key, value] of Object.entries(academicInfo)) {
        if (
          !Object.hasOwn(allowedAcademicFields, key) ||
          typeof value !== "string" ||
          value.length > allowedAcademicFields[key]
        ) {
          return res.status(400).json({
            success: false,
            message: `Invalid academic information field: ${key}`,
          });
        }
      }
    }

    if (
      socialLinks !== undefined &&
      (typeof socialLinks !== "object" ||
        socialLinks === null ||
        Array.isArray(socialLinks))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid social links.",
      });
    }

    const allowedSocialLinks = ["github", "linkedin", "website"];

    if (socialLinks !== undefined) {
      for (const key of Object.keys(socialLinks)) {
        if (!allowedSocialLinks.includes(key)) {
          return res.status(400).json({
            success: false,
            message: `Invalid social link field: ${key}`,
          });
        }

        if (
          typeof socialLinks[key] !== "string" ||
          socialLinks[key].length > 500
        ) {
          return res.status(400).json({
            success: false,
            message: `Invalid ${key} URL.`,
          });
        }
      }
    }

    const arrayFields = {
      skills: 30,
      projects: 30,
      achievements: 30,
      certificates: 30,
    };

    for (const [field, max] of Object.entries(arrayFields)) {
      const value = req.body[field];

      if (
        value !== undefined &&
        (!Array.isArray(value) || value.length > max)
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}. Maximum allowed items: ${max}.`,
        });
      }
    }

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (name !== undefined) user.name = name.trim();
    if (avatar !== undefined) user.avatar = avatar.trim();
    if (bio !== undefined) user.bio = bio.trim();

    if (academicInfo !== undefined) {
      for (const key of Object.keys(allowedAcademicFields)) {
        if (academicInfo[key] !== undefined) {
          user.set(`academicInfo.${key}`, academicInfo[key].trim());
        }
      }
    }

    if (socialLinks !== undefined) {
      for (const key of allowedSocialLinks) {
        if (socialLinks[key] !== undefined) {
          user.set(`socialLinks.${key}`, socialLinks[key].trim());
        }
      }
    }

    if (skills !== undefined) user.skills = skills;
    if (projects !== undefined) user.projects = projects;
    if (achievements !== undefined) user.achievements = achievements;
    if (certificates !== undefined) user.certificates = certificates;

    await user.save();

    res.json({
      success: true,
      message: "Profile updated successfully.",
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
});

// Upload current user's profile picture
router.post(
  "/me/avatar",
  authenticate,
  profileUpload.single("avatar"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image.",
        });
      }

      const result = await uploadProfileImage(req.file);

      const user = await User.findByIdAndUpdate(
        req.user.userId,
        { $set: { avatar: result.secure_url } },
        { new: true }
      );

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      res.json({
        success: true,
        message: "Profile picture updated successfully.",
        user: formatUser(user),
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
