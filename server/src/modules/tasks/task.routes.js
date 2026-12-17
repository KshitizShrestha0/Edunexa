import { Router } from "express";
import mongoose from "mongoose";
import Task from "./task.model.js";
import { authenticate } from "../../middleware/authenticate.js";
import createNotification from "../notifications/notification.service.js";

const router = Router();

router.use(authenticate);

// CREATE TASK

router.post("/", async (req, res) => {
  try {
    const { title, description, priority, dueDate } = req.body;

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Task title is required"
      });
    }

    if (title.trim().length > 120) {
      return res.status(400).json({
        success: false,
        message: "Title cannot exceed 120 characters"
      });
    }

    if (
      description !== undefined &&
      (typeof description !== "string" || description.length > 2000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid description"
      });
    }

    if (
      priority !== undefined &&
      !["low", "medium", "high"].includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority"
      });
    }

    if (
      dueDate !== undefined &&
      dueDate !== null &&
      (typeof dueDate !== "string" || Number.isNaN(Date.parse(dueDate)))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid due date"
      });
    }

    const task = await Task.create({
      user: req.user.userId,
      title: title.trim(),
      description,
      priority,
      dueDate: dueDate || null
    });

    // Automatically create notification
    try {
      await createNotification({
        user: req.user.userId,
        title: "New Task Created",
        message: `Your task "${task.title}" has been created.`,
        type: "task",
        link: "/tasks"
      });
    } catch (notificationError) {
      console.error(
        "Task notification failed:",
        notificationError.message
      );
    }

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: task
    });

  } catch (error) {
    console.error("Task creation error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create task"
    });
  }
});


// GET ALL TASKS
router.get("/", async (req, res) => {
  try {
    const tasks = await Task.find({
      user: req.user.userId
    }).sort({ dueDate: 1, createdAt: -1 });

    res.json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch tasks"
    });
  }
});

// UPDATE TASK
router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID"
      });
    }

    const allowedFields = ["title", "description", "priority", "status", "dueDate"];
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
         !updates.title.trim() || updates.title.trim().length > 120)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task title"
      });
    }

    if (updates.description !== undefined &&
        (typeof updates.description !== "string" || updates.description.length > 2000)) {
      return res.status(400).json({
        success: false,
        message: "Invalid description"
      });
    }

    if (updates.priority !== undefined &&
        !["low", "medium", "high"].includes(updates.priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority"
      });
    }

    if (updates.status !== undefined &&
        !["pending", "in-progress", "completed"].includes(updates.status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status"
      });
    }

    if (updates.dueDate !== undefined && updates.dueDate !== null &&
        (typeof updates.dueDate !== "string" || Number.isNaN(Date.parse(updates.dueDate)))) {
      return res.status(400).json({
        success: false,
        message: "Invalid due date"
      });
    }

    if (updates.title !== undefined) {
      updates.title = updates.title.trim();
    }

    if (updates.dueDate !== undefined && updates.dueDate !== null) {
      updates.dueDate = new Date(updates.dueDate);
    }

    const task = await Task.findOneAndUpdate(
      { _id: id, user: req.user.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    res.json({
      success: true,
      message: "Task updated successfully",
      data: task
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update task"
    });
  }
});

// DELETE TASK
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID"
      });
    }

    const task = await Task.findOneAndDelete({
      _id: id,
      user: req.user.userId
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    res.json({
      success: true,
      message: "Task deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete task"
    });
  }
});

export default router;
