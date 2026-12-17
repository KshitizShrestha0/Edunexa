
import mongoose from "mongoose";
import { Router } from "express";
import { authenticate, authorize } from "../../middleware/authenticate.js";
import Task from "../tasks/task.model.js";
import Exam from "../exams/exam.model.js";
import Assignment from "../assignments/assignment.model.js";
import Submission from "../assignments/submission.model.js";
import createNotification from "../notifications/notification.service.js";
import {
  generatePrivateDownloadUrl
} from "../../services/fileUpload.service.js";

const router = Router();

router.use(authenticate);
router.use(authorize("teacher", "admin"));

const sanitizeAttachments = (attachments = []) =>
  attachments.map((attachment) => {
    const item = attachment.toObject
      ? attachment.toObject()
      : { ...attachment };

    delete item.url;
    return item;
  });

const sanitizeSubmission = (submission) => {
  const data = submission.toObject
    ? submission.toObject()
    : { ...submission };

  data.attachments = sanitizeAttachments(data.attachments);

  data.attempts = (data.attempts || []).map((attempt) => ({
    ...attempt,
    attachments: sanitizeAttachments(attempt.attachments)
  }));

  return data;
};

// Teacher Dashboard
router.get("/dashboard", async (req, res) => {
  try {
    const [totalTasks, totalExams, totalAssignments] = await Promise.all([
      Task.countDocuments({ user: req.user.userId }),
      Exam.countDocuments({ user: req.user.userId }),
      Assignment.countDocuments({ user: req.user.userId })
    ]);

    return res.status(200).json({
      success: true,
      dashboard: { totalTasks, totalExams, totalAssignments }
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load teacher dashboard."
    });
  }
});

// Get teacher assignments
router.get("/assignments", async (req, res) => {
  try {
    const assignments = await Assignment.find({
      assignedTeacher: req.user.userId
    })
      .populate("user", "name email")
      .sort({ dueDate: 1 });

    return res.status(200).json({
      success: true,
      total: assignments.length,
      assignments
    });
  } catch (error) {
    console.error("Teacher assignments error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch teacher assignments."
    });
  }
});

// Review assigned assignment (legacy feedback)
router.patch("/assignments/:id/review", async (req, res) => {
  try {
    const { id } = req.params;
    const { feedback } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID."
      });
    }

    if (
      typeof feedback !== "string" ||
      !feedback.trim() ||
      feedback.trim().length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid feedback is required."
      });
    }

    const assignment = await Assignment.findOneAndUpdate(
      {
        _id: id,
        assignedTeacher: req.user.userId
      },
      {
        $set: {
          feedback: feedback.trim(),
          reviewStatus: "reviewed",
          reviewedAt: new Date()
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    ).populate("user", "name email");

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found or not assigned to you."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Assignment reviewed successfully.",
      data: assignment
    });
  } catch (error) {
    console.error("Assignment review error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to review assignment."
    });
  }
});

// Get teacher submissions
router.get("/submissions", async (req, res) => {
  try {
    const submissions = await Submission.find({
      teacher: req.user.userId
    })
      .populate("student", "name email")
      .populate("assignment", "title subject dueDate")
      .sort({ submittedAt: -1 });

    return res.status(200).json({
      success: true,
      total: submissions.length,
      submissions: submissions.map(sanitizeSubmission)
    });
  } catch (error) {
    console.error("Fetch submissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch submissions."
    });
  }
});

// Generate temporary attachment download URL
router.get(
  "/submissions/:id/attachments/:index/download",
  async (req, res) => {
    try {
      const { id, index } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid submission ID."
        });
      }

      if (!/^(0|[1-9]\d*)$/.test(index)) {
        return res.status(400).json({
          success: false,
          message: "Invalid attachment index."
        });
      }

      const submission = await Submission.findOne({
        _id: id,
        teacher: req.user.userId
      }).select("attachments student");

      if (!submission) {
        return res.status(404).json({
          success: false,
          message: "Submission not found."
        });
      }

      const attachment = submission.attachments[Number(index)];

      if (!attachment) {
        return res.status(404).json({
          success: false,
          message: "Attachment not found."
        });
      }

      if (attachment.deliveryType !== "authenticated") {
        return res.status(409).json({
          success: false,
          message: "This attachment is not stored as a private authenticated file. Please re-upload it."
        });
      }

      const expectedFolder =
        `edunexa/assignments/${submission.student}/`;

      if (
        !attachment.publicId ||
        !attachment.publicId.startsWith(expectedFolder) ||
        !attachment.format ||
        !["image", "raw"].includes(attachment.resourceType)
      ) {
        return res.status(400).json({
          success: false,
          message: "Attachment metadata is incomplete or invalid."
        });
      }

      const url = generatePrivateDownloadUrl({
        publicId: attachment.publicId,
        format: attachment.format,
        resourceType: attachment.resourceType,
        expiresInSeconds: 300
      });

      return res.status(200).json({
        success: true,
        message: "Temporary download URL generated.",
        url,
        expiresInSeconds: 300
      });
    } catch (error) {
      console.error("Attachment download URL error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to generate download URL."
      });
    }
  }
);

// Review student submission and notify student
router.patch("/submissions/:id/review", async (req, res) => {
  try {
    const { id } = req.params;
    const { feedback, grade } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission ID."
      });
    }

    if (
      typeof feedback !== "string" ||
      feedback.trim().length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid feedback is required."
      });
    }

    if (
      typeof grade !== "number" ||
      !Number.isFinite(grade) ||
      grade < 0 ||
      grade > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Grade must be between 0 and 100."
      });
    }

    const previousSubmission = await Submission.findOne({
      _id: id,
      teacher: req.user.userId
    }).select("status");

    if (!previousSubmission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found."
      });
    }

    const isFirstReview = previousSubmission.status !== "reviewed";

    const submission = await Submission.findOneAndUpdate(
      {
        _id: id,
        teacher: req.user.userId
      },
      {
        $set: {
          feedback: feedback.trim(),
          grade,
          status: "reviewed",
          reviewedAt: new Date()
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    )
      .populate("student", "name email")
      .populate("assignment", "title subject");

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found."
      });
    }

    if (isFirstReview) {
      try {
        await createNotification({
          user: submission.student._id,
          title: "Assignment Reviewed",
          message: `Your assignment "${submission.assignment.title}" has been reviewed. Grade: ${submission.grade}/100`,
          type: "assignment",
          link: "/assignments"
        });

        console.log("Review notification created.");
      } catch (notificationError) {
        console.error("Review notification failed:", notificationError);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Submission reviewed successfully.",
      data: sanitizeSubmission(submission)
    });
  } catch (error) {
    console.error("Review submission error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to review submission."
    });
  }
});

export default router;
