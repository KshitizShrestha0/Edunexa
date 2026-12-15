
import { Router } from "express";
import mongoose from "mongoose";
import Answer from "./answer.model.js";
import Question from "./question.model.js";
import { authenticate } from "../../middleware/authenticate.js";

const router = Router();

router.use(authenticate);

// CREATE ANSWER
router.post("/questions/:questionId/answers", async (req, res) => {
  try {
    const { questionId } = req.params;
    const { content } = req.body;

    if (!mongoose.isValidObjectId(questionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID"
      });
    }

    if (
      typeof content !== "string" ||
      !content.trim() ||
      content.trim().length > 10000
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid answer content is required"
      });
    }

    const question = await Question.findById(questionId);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found"
      });
    }

    if (question.status === "closed") {
      return res.status(400).json({
        success: false,
        message: "This question is closed"
      });
    }

    const answer = await Answer.create({
      question: questionId,
      user: req.user.userId,
      content: content.trim()
    });

    res.status(201).json({
      success: true,
      message: "Answer submitted successfully",
      data: answer
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to submit answer"
    });
  }
});

// UPVOTE OR REMOVE UPVOTE
router.patch("/answers/:id/vote", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid answer ID"
      });
    }

    const answer = await Answer.findById(id);

    if (!answer) {
      return res.status(404).json({
        success: false,
        message: "Answer not found"
      });
    }

    const userId = req.user.userId;
    const alreadyVoted = answer.upvotes.some(
      vote => vote.toString() === userId
    );

    if (alreadyVoted) {
      answer.upvotes = answer.upvotes.filter(
        vote => vote.toString() !== userId
      );
    } else {
      answer.upvotes.push(userId);
    }

    await answer.save();

    res.json({
      success: true,
      message: alreadyVoted ? "Upvote removed" : "Answer upvoted",
      upvoteCount: answer.upvotes.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update vote"
    });
  }
});

// ACCEPT ANSWER (ONLY QUESTION OWNER)
router.patch("/answers/:id/accept", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid answer ID"
      });
    }

    const answer = await Answer.findById(id);

    if (!answer) {
      return res.status(404).json({
        success: false,
        message: "Answer not found"
      });
    }

    const question = await Question.findOne({
      _id: answer.question,
      user: req.user.userId
    });

    if (!question) {
      return res.status(403).json({
        success: false,
        message: "Only the question owner can accept an answer"
      });
    }

    await Answer.updateMany(
      { question: question._id },
      { $set: { isAccepted: false } }
    );

    answer.isAccepted = true;
    await answer.save();

    res.json({
      success: true,
      message: "Answer accepted successfully",
      data: answer
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to accept answer"
    });
  }
});

export default router;
