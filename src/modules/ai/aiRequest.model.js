
import mongoose from "mongoose";

const aiRequestSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
    },

    requestHash: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["processing", "completed"],
      default: "processing",
      required: true,
    },

    response: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
  }
);

// One request key per user
aiRequestSchema.index(
  {
    user: 1,
    idempotencyKey: 1,
  },
  {
    unique: true,
  }
);

// Automatically remove expired requests after 24 hours
aiRequestSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const AIRequest = mongoose.model("AIRequest", aiRequestSchema);

export default AIRequest;
