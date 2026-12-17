
import { Router } from "express";
import mongoose from "mongoose";
import Assignment from "./assignment.model.js";
import User from "../users/user.model.js";
import { authenticate } from "../../middleware/authenticate.js";
import createNotification from "../notifications/notification.service.js";
import Submission from "./submission.model.js";
import {
  generatePrivateDownloadUrl
} from "../../services/fileUpload.service.js";

const router = Router();

router.use(authenticate);

const priorities = ["low", "medium", "high"];

const validDate = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) &&
  new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

// Remove legacy permanent URLs from submission responses
const sanitizeSubmission = (submission) => {
  const data = submission.toObject();

  const sanitizeAttachments = (attachments = []) =>
    attachments.map((attachment) => {
      const { url, ...safeAttachment } = attachment;
      return safeAttachment;
    });

  data.attachments = sanitizeAttachments(data.attachments);

  data.attempts = (data.attempts || []).map((attempt) => ({
    ...attempt,
    attachments: sanitizeAttachments(attempt.attachments)
  }));

  return data;
};

// Validate authenticated Cloudinary attachments
const validAttachments = (attachments, userId) => {
  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  return (
    Array.isArray(attachments) &&
    attachments.length <= 5 &&
    attachments.every((file) => {
      if (!file || typeof file !== "object" || Array.isArray(file)) {
        return false;
      }

      if (
        typeof file.name !== "string" ||
        !file.name.trim() ||
        file.name.length > 255
      ) return false;

      if (
        typeof file.publicId !== "string" ||
        !file.publicId.trim() ||
        typeof file.mimeType !== "string"
      ) return false;

      if (!allowedTypes.includes(file.mimeType)) return false;

      if (
        typeof file.size !== "number" ||
        !Number.isFinite(file.size) ||
        file.size <= 0 ||
        file.size > 10 * 1024 * 1024
      ) return false;

      if (
        !["image", "raw"].includes(file.resourceType) ||
        file.deliveryType !== "authenticated"
      ) return false;

      if (
        typeof file.format !== "string" ||
        !file.format.trim()
      ) return false;

      if (
        file.mimeType === "application/pdf" &&
        file.resourceType !== "raw"
      ) return false;

      if (
        file.mimeType !== "application/pdf" &&
        file.resourceType !== "image"
      ) return false;

      const expectedFolder = `edunexa/assignments/${userId}/`;

      if (!file.publicId.startsWith(expectedFolder)) {
        return false;
      }

      return true;
    })
  );
};

// CREATE ASSIGNMENT
router.post("/", async (req, res) => {
  try {
    const {
      title,
      subject,
      description,
      teacher,
      assignedTeacher,
      dueDate,
      priority
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 120 ||
      typeof subject !== "string" ||
      !subject.trim() ||
      subject.trim().length > 100 ||
      !validDate(dueDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid title, subject and due date are required"
      });
    }

    if (
      (description !== undefined &&
        (typeof description !== "string" || description.length > 2000)) ||
      (teacher !== undefined &&
        (typeof teacher !== "string" || teacher.length > 100)) ||
      (priority !== undefined && !priorities.includes(priority))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment details"
      });
    }

    let teacherId = null;

    if (assignedTeacher) {
      if (!mongoose.isValidObjectId(assignedTeacher)) {
        return res.status(400).json({
          success: false,
          message: "Invalid teacher ID"
        });
      }

      const teacherUser = await User.findOne({
        _id: assignedTeacher,
        role: "teacher",
        isActive: true
      });

      if (!teacherUser) {
        return res.status(404).json({
          success: false,
          message: "Teacher not found"
        });
      }

      teacherId = teacherUser._id;
    }

    const assignment = await Assignment.create({
      user: req.user.userId,
      assignedTeacher: teacherId,
      title: title.trim(),
      subject: subject.trim(),
      description,
      teacher,
      dueDate: new Date(`${dueDate}T00:00:00.000Z`),
      priority
    });

    try {
      await createNotification({
        user: req.user.userId,
        title: "New Assignment Added",
        message: `Your ${assignment.subject} assignment "${assignment.title}" has been added.`,
        type: "assignment",
        link: "/assignments"
      });
    } catch (error) {
      console.error("Assignment notification failed:", error.message);
    }

    if (teacherId) {
      try {
        await createNotification({
          user: teacherId,
          title: "New Assignment Assigned",
          message: `A student assigned you "${assignment.title}" in ${assignment.subject}.`,
          type: "assignment",
          link: "/teacher/assignments"
        });
      } catch (error) {
        console.error("Teacher notification failed:", error.message);
      }
    }

    return res.status(201).json({
      success: true,
      message: "Assignment created successfully",
      data: assignment
    });
  } catch (error) {
    console.error("Assignment creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create assignment"
    });
  }
});

// GET ALL OWN ASSIGNMENTS
router.get("/", async (req, res) => {
  try {
    const assignments = await Assignment.find({
      user: req.user.userId
    })
      .populate("assignedTeacher", "name email")
      .sort({ dueDate: 1, createdAt: -1 });

    return res.json({
      success: true,
      count: assignments.length,
      data: assignments
    });
  } catch (error) {
    console.error("Fetch assignments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch assignments"
    });
  }
});

// GET ASSIGNMENT FEEDBACK
router.get("/:id/feedback", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID"
      });
    }

    const assignment = await Assignment.findOne({
      _id: id,
      user: req.user.userId
    }).select("title subject feedback reviewStatus reviewedAt assignedTeacher");

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: assignment
    });
  } catch (error) {
    console.error("Feedback fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch assignment feedback"
    });
  }
});

// UPDATE ASSIGNMENT
router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID"
      });
    }

    const allowedFields = [
      "title",
      "subject",
      "description",
      "teacher",
      "dueDate",
      "priority"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided"
      });
    }

    if (
      updates.title !== undefined &&
      (typeof updates.title !== "string" ||
        !updates.title.trim() ||
        updates.title.trim().length > 120)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid title"
      });
    }

    if (
      updates.subject !== undefined &&
      (typeof updates.subject !== "string" ||
        !updates.subject.trim() ||
        updates.subject.trim().length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid subject"
      });
    }

    if (
      updates.description !== undefined &&
      (typeof updates.description !== "string" ||
        updates.description.length > 2000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid description"
      });
    }

    if (
      updates.teacher !== undefined &&
      (typeof updates.teacher !== "string" ||
        updates.teacher.length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid teacher"
      });
    }

    if (updates.dueDate !== undefined) {
      if (!validDate(updates.dueDate)) {
        return res.status(400).json({
          success: false,
          message: "Invalid due date. Use YYYY-MM-DD"
        });
      }

      updates.dueDate = new Date(`${updates.dueDate}T00:00:00.000Z`);
    }

    if (
      updates.priority !== undefined &&
      !priorities.includes(updates.priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority"
      });
    }

    if (updates.title !== undefined) updates.title = updates.title.trim();
    if (updates.subject !== undefined) updates.subject = updates.subject.trim();

    const assignment = await Assignment.findOneAndUpdate(
      { _id: id, user: req.user.userId },
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    );

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found"
      });
    }

    return res.json({
      success: true,
      message: "Assignment updated successfully",
      data: assignment
    });
  } catch (error) {
    console.error("Assignment update error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update assignment"
    });
  }
});

// DELETE ASSIGNMENT
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID"
      });
    }

    const assignment = await Assignment.findOneAndDelete({
      _id: id,
      user: req.user.userId
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found"
      });
    }

    await Submission.deleteOne({ assignment: id });

    return res.json({
      success: true,
      message: "Assignment deleted successfully"
    });
  } catch (error) {
    console.error("Assignment delete error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete assignment"
    });
  }
});

// SUBMIT OR RESUBMIT ASSIGNMENT
router.post("/:id/submit", async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can submit assignments."
      });
    }

    const { id } = req.params;
    const { answer, attachments = [] } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID."
      });
    }

    if (
      typeof answer !== "string" ||
      answer.length > 10000 ||
      !validAttachments(attachments, req.user.userId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission data or attachment ownership."
      });
    }

    const safeAttachments = attachments.map((file) => ({
      name: file.name.trim(),
      publicId: file.publicId,
      resourceType: file.resourceType,
      deliveryType: file.deliveryType,
      format: file.format,
      mimeType: file.mimeType,
      size: file.size
    }));

    if (!answer.trim() && safeAttachments.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide an answer or at least one attachment."
      });
    }

    const assignment = await Assignment.findOne({
      _id: id,
      user: req.user.userId
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found."
      });
    }

    if (!assignment.assignedTeacher) {
      return res.status(400).json({
        success: false,
        message: "No teacher is assigned to this assignment."
      });
    }

    const existingSubmission = await Submission.findOne({
      assignment: id,
      student: req.user.userId
    });

    const now = new Date();

    const isLate =
      assignment.dueDate &&
      now > new Date(assignment.dueDate);

    const newStatus = isLate ? "late" : "submitted";

    let submission;

    if (!existingSubmission) {
      submission = await Submission.create({
        assignment: assignment._id,
        student: req.user.userId,
        teacher: assignment.assignedTeacher,
        answer: answer.trim(),
        attachments: safeAttachments,
        status: "submitted",
        submittedAt: now
      });
    } else {
      if (existingSubmission.status !== "reviewed") {
        return res.status(409).json({
          success: false,
          message: "Your submission is waiting for teacher review."
        });
      }

      existingSubmission.attempts.push({
        answer: existingSubmission.answer,
        attachments: existingSubmission.attachments,
        submittedAt: existingSubmission.submittedAt
      });

      existingSubmission.answer = answer.trim();
      existingSubmission.attachments = safeAttachments;
      existingSubmission.status = "submitted";
      existingSubmission.submittedAt = now;
      existingSubmission.feedback = "";
      existingSubmission.grade = null;
      existingSubmission.reviewedAt = null;

      submission = await existingSubmission.save();
    }

    assignment.status = newStatus;
    await assignment.save();

    try {
      await createNotification({
        user: assignment.assignedTeacher,
        title: existingSubmission
          ? "Assignment Resubmitted"
          : "New Assignment Submission",
        message: existingSubmission
          ? `A student has resubmitted "${assignment.title}".`
          : `A student has submitted "${assignment.title}".`,
        type: "assignment",
        link: "/teacher/submissions"
      });
    } catch (notificationError) {
      console.error("Submission notification failed:", notificationError);
    }

    return res.status(existingSubmission ? 200 : 201).json({
      success: true,
      message: existingSubmission
        ? "Assignment resubmitted successfully."
        : "Assignment submitted successfully.",
      data: sanitizeSubmission(submission)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Assignment already submitted."
      });
    }

    console.error("Assignment submission error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit assignment."
    });
  }
});

// GET STUDENT SUBMISSION
router.get("/:id/submission", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID."
      });
    }

    const submission = await Submission.findOne({
      assignment: id,
      student: req.user.userId
    })
      .populate("assignment", "title subject dueDate")
      .populate("teacher", "name email")
      .select("-student");

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: sanitizeSubmission(submission)
    });
  } catch (error) {
    console.error("Fetch submission result error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch submission result."
    });
  }
});

// DOWNLOAD OWN SUBMISSION ATTACHMENT
router.get("/:id/submission/attachments/:index/download", async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can download their submission attachments."
      });
    }

    const { id, index } = req.params;

    if (!/^(0|[1-9]\d*)$/.test(index)) {
      return res.status(400).json({
        success: false,
        message: "Invalid download request."
      });
    }

    const attachmentIndex = Number(index);

    if (
      !mongoose.isValidObjectId(id) ||
      !Number.isSafeInteger(attachmentIndex)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid download request."
      });
    }

    const submission = await Submission.findOne({
      assignment: id,
      student: req.user.userId
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Submission not found."
      });
    }

    const attachment = submission.attachments[attachmentIndex];

    if (!attachment) {
      return res.status(404).json({
        success: false,
        message: "Attachment not found."
      });
    }

    const expectedFolder = `edunexa/assignments/${req.user.userId}/`;

    if (
      !attachment.publicId ||
      !attachment.publicId.startsWith(expectedFolder) ||
      attachment.deliveryType !== "authenticated" ||
      !["image", "raw"].includes(attachment.resourceType) ||
      !attachment.format
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid attachment metadata."
      });
    }

    const downloadUrl = generatePrivateDownloadUrl({
      publicId: attachment.publicId,
      format: attachment.format,
      resourceType: attachment.resourceType,
      expiresInSeconds: 300
    });

    return res.status(200).json({
      success: true,
      downloadUrl,
      expiresInSeconds: 300
    });
  } catch (error) {
    console.error("Student attachment download error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate attachment download link."
    });
  }
});

export default router;
