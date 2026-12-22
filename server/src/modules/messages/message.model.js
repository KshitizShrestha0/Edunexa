
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    // Message delivered to receiver
    deliveredAt: {
      type: Date,
      default: null,
    },

    // Message seen by receiver
    readAt: {
      type: Date,
      default: null,
    },

    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
  }
);

// Automatically delete expired messages
messageSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

// Efficient conversation queries
messageSchema.index({
  sender: 1,
  receiver: 1,
  createdAt: -1,
});

messageSchema.index({
  receiver: 1,
  sender: 1,
  createdAt: -1,
});

const Message = mongoose.model("Message", messageSchema);

export default Message;
