
import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    assignedTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },
    teacher: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    dueDate: {
      type: Date,
      required: true
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium"
    },
    status: {
      type: String,
      enum: ["pending", "submitted", "late"],
      default: "pending"
    },

    // Teacher Review
    reviewStatus: {
      type: String,
      enum: ["not-reviewed", "reviewed"],
      default: "not-reviewed"
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },
    reviewedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

assignmentSchema.index({ user: 1, dueDate: 1 });
assignmentSchema.index({ assignedTeacher: 1, status: 1 });

const Assignment = mongoose.model("Assignment", assignmentSchema);

export default Assignment;
