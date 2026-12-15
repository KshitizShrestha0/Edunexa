
import { Router } from "express";
import mongoose from "mongoose";
import Question from "./question.model.js";
import Answer from "./answer.model.js";
import { authenticate } from "../../middleware/authenticate.js";

const router = Router();

router.use(authenticate);

// CREATE QUESTION
router.post("/", async (req, res) => {
  try {
    const { title, content, subject, tags } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 200 ||
      typeof content !== "string" ||
      !content.trim() ||
      content.trim().length > 10000
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid question title and content are required"
      });
    }

    if (
      (subject !== undefined &&
        (typeof subject !== "string" || subject.length > 100)) ||
      (tags !== undefined &&
        (!Array.isArray(tags) ||
         tags.length > 10 ||
         !tags.every(tag =>
           typeof tag === "string" && tag.trim().length <= 30
         )))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid subject or tags"
      });
    }

    const question = await Question.create({
      user: req.user.userId,
      title: title.trim(),
      content: content.trim(),
      subject: subject?.trim() || "General",
      tags: tags?.map(tag => tag.trim()).filter(Boolean) || []
    });

    res.status(201).json({
      success: true,
      message: "Question created successfully",
      data: question
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create question"
    });
  }
});

// GET ALL QUESTIONS
router.get("/", async (req, res) => {
  try {
    const { subject, search, status } = req.query;

    const filter = {};

    if (subject) filter.subject = subject;
    if (status && ["open", "closed"].includes(status)) {
      filter.status = status;
    }

    if (search) {
      filter.$text = { $search: search };
    }

    const questions = await Question.find(filter)
      .populate("user", "name avatar")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: questions.length,
      data: questions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch questions"
    });
  }
});

// GET SINGLE QUESTION WITH ANSWERS
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID"
      });
    }

    const question = await Question.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } },
      { new: true }
    ).populate("user", "name avatar");

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found"
      });
    }

    const answers = await Answer.find({ question: id })
      .populate("user", "name avatar")
      .sort({ isAccepted: -1, createdAt: 1 });

    res.json({
      success: true,
      data: { question, answers }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch question"
    });
  }
});

export default router;
