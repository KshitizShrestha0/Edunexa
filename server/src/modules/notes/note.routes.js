import { Router } from "express";
import mongoose from "mongoose";
import Note from "./note.model.js";
import { authenticate } from "../../middleware/authenticate.js";

const router = Router();

router.use(authenticate);

// CREATE NOTE
router.post("/", async (req, res) => {
  try {
    const { title, subject, content, tags, isFavorite } = req.body;

    if (
      typeof title !== "string" || !title.trim() || title.trim().length > 150 ||
      typeof content !== "string" || !content.trim() || content.length > 50000
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid title and content are required"
      });
    }

    if (subject !== undefined &&
        (typeof subject !== "string" || subject.length > 100)) {
      return res.status(400).json({
        success: false,
        message: "Invalid subject"
      });
    }

    if (
      tags !== undefined &&
      (!Array.isArray(tags) ||
       tags.length > 20 ||
       tags.some(tag => typeof tag !== "string" || tag.length > 30))
    ) {
      return res.status(400).json({
        success: false,
        message: "Tags must be an array of up to 20 strings"
      });
    }

    if (isFavorite !== undefined && typeof isFavorite !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isFavorite must be true or false"
      });
    }

    const note = await Note.create({
      user: req.user.userId,
      title: title.trim(),
      subject: subject?.trim() || "General",
      content,
      tags,
      isFavorite
    });

    res.status(201).json({
      success: true,
      message: "Note created successfully",
      data: note
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create note"
    });
  }
});

// GET ALL NOTES + SEARCH + FILTER
router.get("/", async (req, res) => {
  try {
    const { search, subject, favorite } = req.query;

    const filter = {
      user: req.user.userId
    };

    if (search) {
      if (typeof search !== "string" || search.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Invalid search query"
        });
      }

      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { content: { $regex: escaped, $options: "i" } },
        { tags: { $regex: escaped, $options: "i" } }
      ];
    }

    if (subject) {
      if (typeof subject !== "string" || subject.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Invalid subject filter"
        });
      }
      filter.subject = subject;
    }

    if (favorite !== undefined) {
      if (!["true", "false"].includes(favorite)) {
        return res.status(400).json({
          success: false,
          message: "favorite must be true or false"
        });
      }
      filter.isFavorite = favorite === "true";
    }

    const notes = await Note.find(filter).sort({ updatedAt: -1 });

    res.json({
      success: true,
      count: notes.length,
      data: notes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch notes"
    });
  }
});

// UPDATE NOTE
router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid note ID"
      });
    }

    const allowedFields = [
      "title", "subject", "content", "tags", "isFavorite"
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

    if (updates.title !== undefined &&
        (typeof updates.title !== "string" ||
         !updates.title.trim() || updates.title.trim().length > 150)) {
      return res.status(400).json({
        success: false,
        message: "Invalid title"
      });
    }

    if (updates.subject !== undefined &&
        (typeof updates.subject !== "string" || updates.subject.length > 100)) {
      return res.status(400).json({
        success: false,
        message: "Invalid subject"
      });
    }

    if (updates.content !== undefined &&
        (typeof updates.content !== "string" ||
         !updates.content.trim() || updates.content.length > 50000)) {
      return res.status(400).json({
        success: false,
        message: "Invalid content"
      });
    }

    if (
      updates.tags !== undefined &&
      (!Array.isArray(updates.tags) ||
       updates.tags.length > 20 ||
       updates.tags.some(tag => typeof tag !== "string" || tag.length > 30))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid tags"
      });
    }

    if (updates.isFavorite !== undefined &&
        typeof updates.isFavorite !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isFavorite must be true or false"
      });
    }

    if (updates.title !== undefined) {
      updates.title = updates.title.trim();
    }

    if (updates.subject !== undefined) {
      updates.subject = updates.subject.trim() || "General";
    }

    const note = await Note.findOneAndUpdate(
      { _id: id, user: req.user.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found"
      });
    }

    res.json({
      success: true,
      message: "Note updated successfully",
      data: note
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update note"
    });
  }
});

// DELETE NOTE
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid note ID"
      });
    }

    const note = await Note.findOneAndDelete({
      _id: id,
      user: req.user.userId
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found"
      });
    }

    res.json({
      success: true,
      message: "Note deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete note"
    });
  }
});

export default router;
