import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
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
      maxlength: 150
    },
    subject: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "General"
    },
    content: {
      type: String,
      required: true,
      maxlength: 50000
    },
    tags: {
      type: [String],
      default: []
    },
    isFavorite: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

noteSchema.index({ user: 1, subject: 1, updatedAt: -1 });

const Note = mongoose.model("Note", noteSchema);

export default Note;
