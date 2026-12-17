
import { Router } from "express";
import mongoose from "mongoose";
import Portfolio from "./portfolio.model.js";
import { authenticate } from "../../middleware/authenticate.js";

const router = Router();

// GET: View another student's public portfolio (no login required)
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID."
      });
    }

    const portfolio = await Portfolio.findOne({
      user: userId,
      isPublic: true
    }).select("-user");

    if (!portfolio) {
      return res.status(404).json({
        success: false,
        message: "Public portfolio not found."
      });
    }

    return res.status(200).json({
      success: true,
      portfolio
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch public portfolio."
    });
  }
});

router.use(authenticate);

// GET: Current user's portfolio
router.get("/me", async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne({
      user: req.user.userId
    });

    if (!portfolio) {
      return res.status(404).json({
        success: false,
        message: "Portfolio not found. Create your portfolio first."
      });
    }

    return res.status(200).json({
      success: true,
      portfolio
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch portfolio."
    });
  }
});

// CREATE or UPDATE: Current user's portfolio
router.put("/me", async (req, res) => {
  try {
    const allowedFields = [
      "headline",
      "bio",
      "skills",
      "projects",
      "certificates",
      "achievements",
      "socialLinks",
      "isPublic"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one valid portfolio field is required."
      });
    }

    const portfolio = await Portfolio.findOneAndUpdate(
      { user: req.user.userId },
      {
        $set: updates,
        $setOnInsert: { user: req.user.userId }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return res.status(200).json({
      success: true,
      message: "Portfolio saved successfully.",
      portfolio
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to save portfolio."
    });
  }
});



// Add Certificate
router.post("/certificates", async (req, res) => {
  try {
    const { title, issuer, certificateUrl, issuedAt } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid certificate title is required."
      });
    }

    if (issuer !== undefined &&
        (typeof issuer !== "string" || issuer.length > 120)) {
      return res.status(400).json({
        success: false,
        message: "Invalid certificate issuer."
      });
    }

    if (certificateUrl !== undefined &&
        typeof certificateUrl !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid certificate URL."
      });
    }

    if (issuedAt !== undefined &&
        issuedAt !== null &&
        Number.isNaN(Date.parse(issuedAt))) {
      return res.status(400).json({
        success: false,
        message: "Invalid issue date."
      });
    }

    const portfolio = await Portfolio.findOne({
      user: req.user.userId
    });

    if (!portfolio) {
      return res.status(404).json({
        success: false,
        message: "Create your portfolio first."
      });
    }

    portfolio.certificates.push({
      title: title.trim(),
      issuer: issuer?.trim() || "",
      certificateUrl: certificateUrl?.trim() || "",
      issuedAt: issuedAt || null
    });

    await portfolio.save();

    return res.status(201).json({
      success: true,
      message: "Certificate added successfully.",
      certificates: portfolio.certificates
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to add certificate."
    });
  }
});


// Delete Certificate
router.delete("/certificates/:certificateId", async (req, res) => {
  try {
    const { certificateId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(certificateId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid certificate ID."
      });
    }

    const portfolio = await Portfolio.findOne({
      user: req.user.userId
    });

    if (!portfolio) {
      return res.status(404).json({
        success: false,
        message: "Portfolio not found."
      });
    }

    const certificate = portfolio.certificates.id(certificateId);

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found."
      });
    }

    certificate.deleteOne();
    await portfolio.save();

    return res.status(200).json({
      success: true,
      message: "Certificate deleted successfully."
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete certificate."
    });
  }
});


 // Add Achievement
router.post("/achievements", async (req, res) => {
  try {
    const { title, description, date } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid achievement title is required."
      });
    }

    if (
      description !== undefined &&
      (typeof description !== "string" || description.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid achievement description."
      });
    }

    if (
      date !== undefined &&
      date !== null &&
      Number.isNaN(Date.parse(date))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid achievement date."
      });
    }

    const portfolio = await Portfolio.findOne({
      user: req.user.userId
    });

    if (!portfolio) {
      return res.status(404).json({
        success: false,
        message: "Create your portfolio first."
      });
    }

    portfolio.achievements.push({
      title: title.trim(),
      description: description?.trim() || "",
      date: date || null
    });

    await portfolio.save();

    return res.status(201).json({
      success: true,
      message: "Achievement added successfully.",
      achievements: portfolio.achievements
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to add achievement."
    });
  }
});


router.delete("/achievements/:achievementId", async (req, res) => {
  try {
    const { achievementId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(achievementId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid achievement ID."
      });
    }

    const portfolio = await Portfolio.findOne({
      user: req.user.userId
    });

    if (!portfolio) {
      return res.status(404).json({
        success: false,
        message: "Portfolio not found."
      });
    }

    const achievement = portfolio.achievements.id(achievementId);

    if (!achievement) {
      return res.status(404).json({
        success: false,
        message: "Achievement not found."
      });
    }

    achievement.deleteOne();
    await portfolio.save();

    return res.status(200).json({
      success: true,
      message: "Achievement deleted successfully."
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete achievement."
    });
  }
});


export default router;
