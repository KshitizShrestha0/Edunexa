
import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000
    },
    subject: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "General"
    },
    tags: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open"
    },
    views: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

questionSchema.index({ subject: 1, createdAt: -1 });
questionSchema.index({ title: "text", content: "text", tags: "text" });

const Question = mongoose.model("Question", questionSchema);

export default Question;
