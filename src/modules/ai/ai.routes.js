
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createHash } from "crypto";

import { authenticate } from "../../middleware/authenticate.js";
import groq from "../../config/groq.js";
import Conversation from "./conversation.model.js";
import AIRequest from "./aiRequest.model.js";

const router = Router();

router.use(authenticate);

// AI Chat Rate Limiter
const aiChatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user.userId),

  handler: (req, res) => {
    return res.status(429).json({
      success: false,
      message: "Too many AI requests. Please try again after 15 minutes.",
    });
  },
});

// Groq models
const models = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
];

// Conversation limits
const MAX_MESSAGES = 100;
const CONTEXT_MESSAGES = 20;

// Validate MongoDB ObjectId
const isValidId = (id) => {
  return typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id);
};

// Generate request hash
const generateRequestHash = (message, conversationId) => {
  return createHash("sha256")
    .update(JSON.stringify({
      message,
      conversationId: conversationId || null,
    }))
    .digest("hex");
};

// Generate AI response with timeout
const generateAIResponse = async (model, messages) => {
  let timeout;

  try {
    return await Promise.race([
      groq.chat.completions.create({
        model,
        messages,
        max_completion_tokens: 1000,
      }),

      new Promise((_, reject) => {
        timeout = setTimeout(() => {
          reject(new Error("AI_REQUEST_TIMEOUT"));
        }, 30000);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
};

// Check temporary AI errors
const isTemporaryAIError = (error) => {
  const status = Number(error?.status || error?.statusCode);

  return (
    error?.message === "AI_REQUEST_TIMEOUT" ||
    [408, 429, 500, 502, 503, 504].includes(status)
  );
};

// Delete unfinished idempotency record
const removePendingRequest = async (requestRecord) => {
  if (requestRecord?._id) {
    await AIRequest.deleteOne({
      _id: requestRecord._id,
      status: "processing",
    });
  }
};

// AI Chat
router.post("/chat", aiChatLimiter, async (req, res) => {
  let requestRecord = null;

  try {
    // Validate request body
    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body.",
      });
    }

    const { message, conversationId } = req.body;

    // Validate message
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid question.",
      });
    }

    const cleanMessage = message.trim();

    if (cleanMessage.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 2000 characters.",
      });
    }

    // Validate conversation ID
    if (
      conversationId !== undefined &&
      !isValidId(conversationId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    // Validate Idempotency Key
    const idempotencyKey = req.get("Idempotency-Key");

    if (
      typeof idempotencyKey !== "string" ||
      idempotencyKey.length < 8 ||
      idempotencyKey.length > 128 ||
      !/^[a-zA-Z0-9_-]+$/.test(idempotencyKey)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid Idempotency-Key header is required.",
      });
    }

    // Find existing conversation
    let conversation = null;

    if (conversationId !== undefined) {
      conversation = await Conversation.findOne({
        _id: conversationId,
        user: req.user.userId,
      });

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found.",
        });
      }
    }

    // Generate request hash
    const requestHash = generateRequestHash(
      cleanMessage,
      conversationId
    );

    // Create atomic request reservation
    try {
      requestRecord = await AIRequest.create({
        user: req.user.userId,
        idempotencyKey,
        requestHash,
        status: "processing",
      });
    } catch (error) {
      if (error.code === 11000) {
        const existingRequest = await AIRequest.findOne({
          user: req.user.userId,
          idempotencyKey,
        });

        if (!existingRequest) {
          return res.status(409).json({
            success: false,
            message: "Request conflict. Please retry.",
          });
        }

        if (existingRequest.requestHash !== requestHash) {
          return res.status(409).json({
            success: false,
            message: "Idempotency key already used for another request.",
          });
        }

        if (existingRequest.status === "completed") {
          return res.status(200).json(existingRequest.response);
        }

        return res.status(409).json({
          success: false,
          message: "This request is already being processed. Please retry later.",
        });
      }

      throw error;
    }

    // Prepare conversation context
    const previousMessages = conversation
      ? conversation.messages.slice(-CONTEXT_MESSAGES)
      : [];

    const messages = [
      {
        role: "system",
        content: `
You are Edunexa AI Study Assistant.

Explain academic topics in simple language.
Use examples where useful.
Give clear, accurate, student-friendly answers.
Explain programming concepts step by step.
Help students understand mathematics and science.
Guide unrelated questions back toward learning.
Use Markdown formatting when helpful.
        `.trim(),
      },

      ...previousMessages.map((item) => ({
        role: item.role === "assistant" ? "assistant" : "user",
        content: item.content,
      })),

      {
        role: "user",
        content: cleanMessage,
      },
    ];

    // Generate response using fallback models
    let answer = null;
    let lastError = null;

    for (const model of models) {
      try {
        const response = await generateAIResponse(model, messages);

        const generatedAnswer =
          response?.choices?.[0]?.message?.content;

        if (typeof generatedAnswer === "string" && generatedAnswer.trim()) {
          answer = generatedAnswer.trim();
          break;
        }

        throw new Error("EMPTY_AI_RESPONSE");
      } catch (error) {
        lastError = error;

        if (
          error.message === "EMPTY_AI_RESPONSE" ||
          isTemporaryAIError(error)
        ) {
          console.error(`Groq model ${model} failed:`, error.message);
          continue;
        }

        console.error("Groq API error:", error);

        await removePendingRequest(requestRecord);
        requestRecord = null;

        return res.status(502).json({
          success: false,
          message: "AI service failed. Please try again later.",
        });
      }
    }

    // All models failed
    if (!answer) {
      console.error("All Groq models failed:", lastError);

      await removePendingRequest(requestRecord);
      requestRecord = null;

      return res.status(503).json({
        success: false,
        message: "AI is currently unavailable. Please try again later.",
      });
    }

    // Create new conversation if needed
    if (!conversation) {
      conversation = new Conversation({
        user: req.user.userId,
        title: cleanMessage.slice(0, 60),
        messages: [],
      });
    }

    // Save user question and AI answer
    conversation.messages.push(
      {
        role: "user",
        content: cleanMessage,
      },
      {
        role: "assistant",
        content: answer,
      }
    );

    // Keep latest 100 messages
    if (conversation.messages.length > MAX_MESSAGES) {
      conversation.messages = conversation.messages.slice(-MAX_MESSAGES);
    }

    conversation.lastMessageAt = new Date();

    await conversation.save();

    // Prepare API response
    const result = {
      success: true,
      message: "AI response generated and saved successfully.",
      data: {
        conversationId: conversation._id,
        title: conversation.title,
        answer,
      },
    };

    // Mark request completed
    await AIRequest.updateOne(
      { _id: requestRecord._id },
      {
        $set: {
          status: "completed",
          response: result,
        },
      }
    );

    requestRecord = null;

    return res.status(200).json(result);
  } catch (error) {
    console.error("AI chat error:", error);

    if (requestRecord) {
      try {
        await removePendingRequest(requestRecord);
      } catch (cleanupError) {
        console.error("AI request cleanup error:", cleanupError);
      }
    }

    return res.status(500).json({
      success: false,
      message: "An internal server error occurred.",
    });
  }
});

// Get all conversations
router.get("/conversations", async (req, res) => {
  try {
    const conversations = await Conversation.find({
      user: req.user.userId,
    })
      .select("title lastMessageAt createdAt updatedAt")
      .sort({ lastMessageAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      total: conversations.length,
      conversations,
    });
  } catch (error) {
    console.error("Conversation history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversation history.",
    });
  }
});

// Get specific conversation
router.get("/conversations/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await Conversation.findOne({
      _id: id,
      user: req.user.userId,
    }).lean();

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: conversation,
    });
  } catch (error) {
    console.error("Conversation detail error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversation.",
    });
  }
});

// Delete conversation
router.delete("/conversations/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await Conversation.findOneAndDelete({
      _id: id,
      user: req.user.userId,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Conversation deleted successfully.",
    });
  } catch (error) {
    console.error("Delete conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete conversation.",
    });
  }
});

export default router;
