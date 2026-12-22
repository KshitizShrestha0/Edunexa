import mongoose from "mongoose";

const examReminderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
      index: true,
    },
    channel: {
      type: String,
      enum: ["email", "push"],
      required: true,
    },
    offsetHours: {
      type: Number,
      enum: [72, 48, 24, 6],
      required: true,
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "sent", "failed", "cancelled"],
      default: "pending",
      index: true,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    error: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

examReminderSchema.index(
  { exam: 1, channel: 1, offsetHours: 1 },
  { unique: true }
);

examReminderSchema.index({ status: 1, scheduledAt: 1 });

const ExamReminder = mongoose.model("ExamReminder", examReminderSchema);

export default ExamReminder;