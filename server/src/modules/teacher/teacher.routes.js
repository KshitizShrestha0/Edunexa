
import mongoose from "mongoose";
import { Router } from "express";

import {
  authenticate,
  authorize
} from "../../middleware/authenticate.js";

import Task from "../tasks/task.model.js";
import Exam from "../exams/exam.model.js";
import Assignment from "../assignments/assignment.model.js";
import Submission from "../assignments/submission.model.js";
import User from "../users/user.model.js";

import createNotification from "../notifications/notification.service.js";

import {
  generatePrivateDownloadUrl
} from "../../services/fileUpload.service.js";

const router = Router();

router.use(authenticate);
router.use(authorize("teacher", "admin"));

// ------------------------------
// Helpers
// ------------------------------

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

// ------------------------------
// Teacher Dashboard
// ------------------------------

router.get("/dashboard", async (req, res) => {
  try {
    const teacherId = req.user.userId;

    const [
      totalTasks,
      totalExams,
      totalAssignments,
      totalStudents,
      totalSubmissions,
      pendingReviews
    ] = await Promise.all([
      Task.countDocuments({ user: teacherId }),
      Exam.countDocuments({ user: teacherId }),
      Assignment.countDocuments({ assignedTeacher: teacherId }),
      User.countDocuments({
        role: "student",
        isActive: true,
        approvalStatus: "approved"
      }),
      Submission.countDocuments({ teacher: teacherId }),
      Submission.countDocuments({
        teacher: teacherId,
        status: "submitted"
      })
    ]);

    return res.status(200).json({
      success: true,
      dashboard: {
        totalTasks,
        totalExams,
        totalAssignments,
        totalStudents,
        totalSubmissions,
        pendingReviews
      }
    });
  } catch (error) {
    console.error("Dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load teacher dashboard."
    });
  }
});

// ------------------------------
// Get Students
// ------------------------------

router.get("/students", async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();

    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
    );

    const filter = {
      role: "student",
      isActive: true,
      approvalStatus: "approved"
    };

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } }
      ];
    }

    const [students, total] = await Promise.all([
      User.find(filter)
        .select("name email avatar createdAt")
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      students
    });
  } catch (error) {
    console.error("Fetch students error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch students."
    });
  }
});

// ------------------------------
// Create Assignment
// ------------------------------

router.post("/assignments", async (req, res) => {
  try {
    const {
      title,
      subject,
      description = "",
      dueDate,
      priority = "medium",
      studentIds
    } = req.body;

    // Validate title
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "Title is required and must be under 120 characters."
      });
    }

    // Validate subject
    if (
      typeof subject !== "string" ||
      !subject.trim() ||
      subject.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid subject is required."
      });
    }

    // Validate description
    if (
      typeof description !== "string" ||
      description.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be under 2000 characters."
      });
    }

    // Validate due date
    const parsedDueDate = new Date(dueDate);

    if (
      !dueDate ||
      Number.isNaN(parsedDueDate.getTime()) ||
      parsedDueDate <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid future due date is required."
      });
    }

    // Validate priority
    if (!["low", "medium", "high"].includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Priority must be low, medium, or high."
      });
    }

    // Validate selected students
    if (
      studentIds !== undefined &&
      (
        !Array.isArray(studentIds) ||
        studentIds.length === 0 ||
        studentIds.length > 200
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Select between 1 and 200 students."
      });
    }

    let targetStudents;

    if (studentIds) {
      const uniqueIds = [...new Set(studentIds.map(String))];

      if (
        uniqueIds.some(
          (id) => !mongoose.Types.ObjectId.isValid(id)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "One or more student IDs are invalid."
        });
      }

      targetStudents = await User.find({
        _id: { $in: uniqueIds },
        role: "student",
        isActive: true,
        approvalStatus: "approved"
      }).select("_id name email");

      if (targetStudents.length !== uniqueIds.length) {
        return res.status(400).json({
          success: false,
          message: "Some selected students are unavailable or not approved."
        });
      }
    } else {
      targetStudents = await User.find({
        role: "student",
        isActive: true,
        approvalStatus: "approved"
      }).select("_id name email");
    }

    if (!targetStudents.length) {
      return res.status(404).json({
        success: false,
        message: "No approved active students found."
      });
    }

    // Get teacher name
    const teacher = await User.findById(req.user.userId)
      .select("name");

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Teacher account not found."
      });
    }

    // Create one assignment for each student
    const assignmentDocuments = targetStudents.map((student) => ({
      user: student._id,
      assignedTeacher: req.user.userId,
      title: title.trim(),
      subject: subject.trim(),
      description: description.trim(),
      teacher: teacher.name,
      dueDate: parsedDueDate,
      priority,
      status: "pending"
    }));

    const assignments = await Assignment.insertMany(
      assignmentDocuments,
      { ordered: true }
    );

    // Notify students
    const notificationResults = await Promise.allSettled(
      targetStudents.map((student) =>
        createNotification({
          user: student._id,
          title: "New Assignment",
          message: `Your teacher assigned "${title.trim()}" in ${subject.trim()}. Due: ${parsedDueDate.toLocaleDateString()}.`,
          type: "assignment",
          link: "/assignments"
        })
      )
    );

    const notificationFailures = notificationResults.filter(
      (result) => result.status === "rejected"
    ).length;

    return res.status(201).json({
      success: true,
      message: "Assignment created successfully.",
      totalAssigned: assignments.length,
      notificationFailures,
      assignments
    });
  } catch (error) {
    console.error("Create assignment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create assignment."
    });
  }
});

// ------------------------------
// Get Teacher Assignments
// ------------------------------

router.get("/assignments", async (req, res) => {
  try {
    const assignments = await Assignment.find({
      assignedTeacher: req.user.userId
    })
      .populate("user", "name email avatar")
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

// ------------------------------
// Review Assignment (Legacy)
// ------------------------------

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

// ------------------------------
// Get Teacher Submissions
// ------------------------------

router.get("/submissions", async (req, res) => {
  try {
    const submissions = await Submission.find({
      teacher: req.user.userId
    })
      .populate("student", "name email avatar")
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

// ------------------------------
// Download Submission Attachment
// ------------------------------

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

// ------------------------------
// Review Submission and Notify Student
// ------------------------------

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

    // Notify on first review and subsequent result updates
    try {
      await createNotification({
        user: submission.student._id,
        title: "Assignment Result Updated",
        message: `Your assignment "${submission.assignment.title}" has been reviewed. Grade: ${submission.grade}/100. Feedback: ${submission.feedback || "No feedback provided."}`,
        type: "assignment",
        link: "/assignments"
      });
    } catch (notificationError) {
      console.error(
        "Review notification failed:",
        notificationError
      );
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
