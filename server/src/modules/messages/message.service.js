
import mongoose from "mongoose";
import User from "../users/user.model.js";
import Message from "./message.model.js";

const MESSAGE_EXPIRY = 24 * 60 * 60 * 1000;

export const sendMessage = async ({
  senderId,
  receiverId,
  content,
}) => {
  if (
    !mongoose.Types.ObjectId.isValid(senderId) ||
    !mongoose.Types.ObjectId.isValid(receiverId)
  ) {
    throw new Error("Invalid user ID");
  }

  if (senderId === receiverId) {
    throw new Error("You cannot message yourself");
  }

  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Message cannot be empty");
  }

  if (content.trim().length > 5000) {
    throw new Error("Message cannot exceed 5000 characters");
  }

  const receiver = await User.findById(receiverId).select(
    "_id role isActive approvalStatus"
  );

  if (!receiver || !receiver.isActive) {
    throw new Error("Recipient is unavailable");
  }

  const approvalStatus = receiver.approvalStatus || "approved";

  if (
    receiver.role !== "admin" &&
    approvalStatus !== "approved"
  ) {
    throw new Error("Recipient is not approved");
  }

  const message = await Message.create({
    sender: senderId,
    receiver: receiverId,
    content: content.trim(),
    expiresAt: new Date(Date.now() + MESSAGE_EXPIRY),
  });

  return message;
};

// Mark a message as delivered
export const markMessageDelivered = async ({
  messageId,
  receiverId,
}) => {
  if (
    !mongoose.Types.ObjectId.isValid(messageId) ||
    !mongoose.Types.ObjectId.isValid(receiverId)
  ) {
    throw new Error("Invalid message or user ID");
  }

  return Message.findOneAndUpdate(
    {
      _id: messageId,
      receiver: receiverId,
      deliveredAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        deliveredAt: new Date(),
      },
    },
    {
      new: true,
    }
  );
};

// Mark all incoming messages in a conversation as read
export const markConversationRead = async ({
  userId,
  otherUserId,
}) => {
  if (
    !mongoose.Types.ObjectId.isValid(userId) ||
    !mongoose.Types.ObjectId.isValid(otherUserId)
  ) {
    throw new Error("Invalid user ID");
  }

  const now = new Date();

  return Message.updateMany(
    {
      sender: otherUserId,
      receiver: userId,
      readAt: null,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        deliveredAt: now,
        readAt: now,
      },
    }
  );
};

export const getConversation = async ({
  userId,
  otherUserId,
}) => {
  if (
    !mongoose.Types.ObjectId.isValid(userId) ||
    !mongoose.Types.ObjectId.isValid(otherUserId)
  ) {
    throw new Error("Invalid user ID");
  }

  const otherUser = await User.findById(otherUserId).select("_id");

  if (!otherUser) {
    throw new Error("User not found");
  }

  return Message.find({
    expiresAt: { $gt: new Date() },
    $or: [
      { sender: userId, receiver: otherUserId },
      { sender: otherUserId, receiver: userId },
    ],
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
};
