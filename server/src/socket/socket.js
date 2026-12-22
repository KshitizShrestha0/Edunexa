
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../modules/users/user.model.js";
import {
  sendMessage,
  markMessageDelivered,
  markConversationRead,
} from "../modules/messages/message.service.js";

const onlineUsers = new Map();
const lastSeenUsers = new Map();

const getTokenFromCookie = (cookieHeader = "") => {
  const tokenCookie = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("token="));

  if (!tokenCookie) return null;

  try {
    return decodeURIComponent(tokenCookie.substring(6));
  } catch {
    return null;
  }
};

const emitPresenceList = (socket) => {
  socket.emit("presence:list", {
    userIds: [...onlineUsers.keys()],
    lastSeen: Object.fromEntries(lastSeenUsers),
  });
};

export const initializeSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = getTokenFromCookie(
        socket.handshake.headers.cookie
      );

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.userId).select(
        "_id role isActive approvalStatus"
      );

      if (!user || !user.isActive) {
        return next(new Error("Account unavailable"));
      }

      const approvalStatus = user.approvalStatus || "approved";

      if (
        user.role !== "admin" &&
        approvalStatus !== "approved"
      ) {
        return next(new Error("Account not approved"));
      }

      socket.data.user = {
        userId: user._id.toString(),
        role: user.role,
      };

      next();
    } catch (error) {
      console.error("Socket authentication error:", error.message);
      next(new Error("Invalid or expired session"));
    }
  });

  io.on("connection", (socket) => {
    const { userId } = socket.data.user;

    socket.join(`user:${userId}`);

    // Track multiple tabs and devices
    const socketCount = onlineUsers.get(userId) || 0;
    onlineUsers.set(userId, socketCount + 1);

    if (socketCount === 0) {
      io.emit("presence:online", { userId });
    }

    emitPresenceList(socket);

    console.log(`User connected: ${userId}`);

    // Request current online users
    socket.on("presence:get", () => {
      emitPresenceList(socket);
    });

    // Send private message
    socket.on("message:send", async (payload, callback) => {
      if (typeof callback !== "function") return;

      try {
        const { receiverId, content } = payload || {};

        const message = await sendMessage({
          senderId: userId,
          receiverId,
          content,
        });

        const messageData = message.toObject();

        // Immediately confirm that the message was saved
        callback({
          success: true,
          message: messageData,
        });

        // Show the sent message to the sender
        io.to(`user:${userId}`).emit(
          "message:new",
          messageData
        );

        // Deliver to receiver and wait for client acknowledgement
        io.to(`user:${receiverId}`)
          .timeout(5000)
          .emit("message:new", messageData, async (error, responses = []) => {
            if (error) return;

            const received = responses.some(
              (response) => response?.received === true
            );

            if (!received) return;

            try {
              const updatedMessage = await markMessageDelivered({
                messageId: messageData._id,
                receiverId,
              });

              if (updatedMessage) {
                io.to(`user:${userId}`).emit("message:delivered", {
                  messageId: messageData._id.toString(),
                  receiverId,
                  deliveredAt: updatedMessage.deliveredAt,
                });
              }
            } catch (deliveryError) {
              console.error(
                "Delivery status update failed:",
                deliveryError.message
              );
            }
          });
      } catch (error) {
        callback({
          success: false,
          message: error.message || "Message could not be sent",
        });
      }
    });

    // Mark incoming messages as read
    socket.on("message:read", async (payload = {}) => {
      try {
        const senderId = payload?.senderId;

        if (
          !mongoose.Types.ObjectId.isValid(senderId) ||
          senderId === userId
        ) {
          return;
        }

        await markConversationRead({
          userId,
          otherUserId: senderId,
        });

        // Notify original sender that their messages were seen
        io.to(`user:${senderId}`).emit("message:seen", {
          readerId: userId,
          senderId,
          readAt: new Date(),
        });
      } catch (error) {
        console.error("Read receipt error:", error.message);
      }
    });

    // Typing started
    socket.on("typing:start", (payload = {}) => {
      const receiverId = payload?.receiverId;

      if (
        !mongoose.Types.ObjectId.isValid(receiverId) ||
        receiverId === userId
      ) return;

      io.to(`user:${receiverId}`).emit("typing:start", {
        userId,
      });
    });

    // Typing stopped
    socket.on("typing:stop", (payload = {}) => {
      const receiverId = payload?.receiverId;

      if (
        !mongoose.Types.ObjectId.isValid(receiverId) ||
        receiverId === userId
      ) return;

      io.to(`user:${receiverId}`).emit("typing:stop", {
        userId,
      });
    });

    // Handle disconnect
    socket.on("disconnect", () => {
      const count = onlineUsers.get(userId) || 0;

      if (count <= 1) {
        onlineUsers.delete(userId);

        const lastSeenAt = new Date();
        lastSeenUsers.set(userId, lastSeenAt.toISOString());

        io.emit("presence:offline", {
          userId,
          lastSeenAt: lastSeenAt.toISOString(),
        });
      } else {
        onlineUsers.set(userId, count - 1);
      }

      console.log(`User disconnected: ${userId}`);
    });
  });

  return io;
};
