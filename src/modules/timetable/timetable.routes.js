import { Router } from "express";
import mongoose from "mongoose";
import Timetable from "./timetable.model.js";
import { authenticate } from "../../middleware/authenticate.js";

const router = Router();

const validDays = [
  "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday", "Sunday"
];

const validTime = (value) =>
  typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

router.use(authenticate);

router.post("/", async (req, res, next) => {
  try {
    const { subject, teacher, day, startTime, endTime, room, color } = req.body;

    if (
      typeof subject !== "string" || !subject.trim() ||
      !validDays.includes(day) ||
      !validTime(startTime) ||
      !validTime(endTime) ||
      startTime >= endTime ||
      (teacher !== undefined && typeof teacher !== "string") ||
      (room !== undefined && typeof room !== "string") ||
      (color !== undefined && (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color)))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid timetable details"
      });
    }

    const timetable = await Timetable.create({
      user: req.user.userId,
      subject: subject.trim(),
      teacher,
      day,
      startTime,
      endTime,
      room,
      color
    });

    res.status(201).json({
      success: true,
      message: "Timetable created successfully",
      timetable
    });
  } catch (error) {
    next(error);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const timetables = await Timetable.find({
      user: req.user.userId
    }).sort({ day: 1, startTime: 1 });

    res.json({ success: true, count: timetables.length, timetables });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid timetable ID" });
    }

    const allowed = ["subject", "teacher", "day", "startTime", "endTime", "room", "color"];
    const updates = {};

    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (
      Object.keys(updates).length === 0 ||
      (updates.subject !== undefined && (typeof updates.subject !== "string" || !updates.subject.trim())) ||
      (updates.day !== undefined && !validDays.includes(updates.day)) ||
      (updates.startTime !== undefined && !validTime(updates.startTime)) ||
      (updates.endTime !== undefined && !validTime(updates.endTime)) ||
      (updates.color !== undefined && (typeof updates.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(updates.color)))
    ) {
      return res.status(400).json({ success: false, message: "Invalid update details" });
    }

    const existing = await Timetable.findOne({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: "Timetable not found" });
    }

    const start = updates.startTime ?? existing.startTime;
    const end = updates.endTime ?? existing.endTime;

    if (start >= end) {
      return res.status(400).json({ success: false, message: "End time must be after start time" });
    }

    const timetable = await Timetable.findOneAndUpdate(
      { _id: req.params.id, user: req.user.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.json({ success: true, message: "Timetable updated", timetable });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid timetable ID" });
    }

    const timetable = await Timetable.findOneAndDelete({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!timetable) {
      return res.status(404).json({ success: false, message: "Timetable not found" });
    }

    res.json({ success: true, message: "Timetable deleted successfully" });
  } catch (error) {
    next(error);
  }
});

export default router;
