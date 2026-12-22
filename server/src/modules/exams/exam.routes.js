
import { Router } from "express";
import mongoose from "mongoose";
import Exam from "./exam.model.js";
import { authenticate } from "../../middleware/authenticate.js";
import createNotification from "../notifications/notification.service.js";
import {
  scheduleExamReminders,
  cancelExamReminders,
} from "./examReminder.service.js";

const router = Router();

router.use(authenticate);

// CREATE EXAM
router.post("/", async (req, res) => {
  try {
    const {
      title,
      subject,
      examDate,
      startTime,
      endTime,
      location,
      description,
    } = req.body;

    if (
      typeof title !== "string" || !title.trim() ||
      typeof subject !== "string" || !subject.trim() ||
      typeof examDate !== "string" ||
      typeof startTime !== "string" ||
      typeof endTime !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, subject, exam date and times are required",
      });
    }

    if (
      title.trim().length > 120 ||
      subject.trim().length > 100 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(examDate) ||
      Number.isNaN(Date.parse(`${examDate}T00:00:00Z`)) ||
      new Date(`${examDate}T00:00:00Z`).toISOString().slice(0, 10) !== examDate ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
      startTime >= endTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam details or time range",
      });
    }

    if (
      (location !== undefined &&
        (typeof location !== "string" || location.length > 150)) ||
      (description !== undefined &&
        (typeof description !== "string" || description.length > 1000))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid location or description",
      });
    }

    const exam = await Exam.create({
      user: req.user.userId,
      title: title.trim(),
      subject: subject.trim(),
      examDate: new Date(`${examDate}T00:00:00.000Z`),
      startTime,
      endTime,
      location,
      description,
    });

    try {
      await scheduleExamReminders(exam);
    } catch (reminderError) {
      console.error("Exam reminder scheduling failed:", reminderError);
    }

    try {
      await createNotification({
        user: req.user.userId,
        title: "New Exam Added",
        message: `Your ${exam.subject} exam "${exam.title}" has been added.`,
        type: "exam",
        link: "/exams",
      });
    } catch (notificationError) {
      console.error("Exam notification failed:", notificationError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Exam created successfully",
      data: exam,
    });
  } catch (error) {
    console.error("Exam creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create exam",
    });
  }
});

// GET ALL EXAMS
router.get("/", async (req, res) => {
  try {
    const exams = await Exam.find({
      user: req.user.userId,
    }).sort({ examDate: 1, startTime: 1 });

    res.json({
      success: true,
      count: exams.length,
      data: exams,
    });
  } catch (error) {
    console.error("Fetch exams error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch exams",
    });
  }
});

// UPDATE EXAM
router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID",
      });
    }

    const allowedFields = [
      "title",
      "subject",
      "examDate",
      "startTime",
      "endTime",
      "location",
      "description",
      "status",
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
        message: "No valid fields provided",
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
        message: "Invalid title",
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
        message: "Invalid subject",
      });
    }

    if (updates.examDate !== undefined) {
      if (
        typeof updates.examDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(updates.examDate) ||
        Number.isNaN(Date.parse(`${updates.examDate}T00:00:00Z`)) ||
        new Date(`${updates.examDate}T00:00:00Z`).toISOString().slice(0, 10) !== updates.examDate
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid exam date",
        });
      }

      updates.examDate = new Date(`${updates.examDate}T00:00:00.000Z`);
    }

    for (const field of ["startTime", "endTime"]) {
      if (
        updates[field] !== undefined &&
        (typeof updates[field] !== "string" ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(updates[field]))
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}`,
        });
      }
    }

    if (
      updates.location !== undefined &&
      (typeof updates.location !== "string" || updates.location.length > 150)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid location",
      });
    }

    if (
      updates.description !== undefined &&
      (typeof updates.description !== "string" || updates.description.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid description",
      });
    }

    if (
      updates.status !== undefined &&
      !["upcoming", "completed"].includes(updates.status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const currentExam = await Exam.findOne({
      _id: id,
      user: req.user.userId,
    });

    if (!currentExam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found",
      });
    }

    const effectiveStart = updates.startTime ?? currentExam.startTime;
    const effectiveEnd = updates.endTime ?? currentExam.endTime;

    if (effectiveStart >= effectiveEnd) {
      return res.status(400).json({
        success: false,
        message: "Start time must be earlier than end time",
      });
    }

    const exam = await Exam.findOneAndUpdate(
      { _id: id, user: req.user.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    try {
      if (exam.status === "completed") {
        await cancelExamReminders(exam._id);
      } else {
        await scheduleExamReminders(exam);
      }
    } catch (reminderError) {
      console.error("Exam reminder update failed:", reminderError);
    }

    return res.json({
      success: true,
      message: "Exam updated successfully",
      data: exam,
    });
  } catch (error) {
    console.error("Exam update error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update exam",
    });
  }
});

// DELETE EXAM
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID",
      });
    }

    const exam = await Exam.findOne({
      _id: id,
      user: req.user.userId,
    });

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found",
      });
    }

    await cancelExamReminders(exam._id);
    await Exam.deleteOne({ _id: exam._id });

    return res.json({
      success: true,
      message: "Exam deleted successfully",
    });
  } catch (error) {
    console.error("Exam deletion error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete exam",
    });
  }
});

export default router;
