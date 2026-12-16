
import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 255,
      required: true
    },
    publicId: {
      type: String,
      trim: true,
      required: true
    },
    resourceType: {
      type: String,
      enum: ["image", "raw"],
      required: true
    },
    deliveryType: {
      type: String,
      enum: ["authenticated"],
      default: "authenticated",
      required: true
    },
    format: {
      type: String,
      trim: true,
      required: true
    },
    mimeType: {
      type: String,
      trim: true,
      required: true
    },
    size: {
      type: Number,
      min: 1,
      required: true
    }
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    answer: {
      type: String,
      trim: true,
      maxlength: 10000,
      default: ""
    },
    attachments: {
      type: [attachmentSchema],
      default: []
    },
    submittedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

const submissionSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assignment",
      required: true,
      index: true
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    answer: {
      type: String,
      trim: true,
      maxlength: 10000,
      default: ""
    },
    attachments: {
      type: [attachmentSchema],
      default: []
    },
    attempts: {
      type: [attemptSchema],
      default: []
    },
    status: {
      type: String,
      enum: ["submitted", "reviewed"],
      default: "submitted"
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },
    grade: {
      type: Number,
      min: 0,
      max: 100,
      default: null
    },
    submittedAt: {
      type: Date,
      default: Date.now
    },
    reviewedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

submissionSchema.index(
  { assignment: 1, student: 1 },
  { unique: true }
);

const Submission = mongoose.model("Submission", submissionSchema);

export default Submission;
