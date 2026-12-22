
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../modules/users/user.model.js";
import { sendMessage } from "../modules/messages/message.service.js";

const onlineUsers = new Map();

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

    // Track multiple tabs/devices
    const socketCount = onlineUsers.get(userId) || 0;
    onlineUsers.set(userId, socketCount + 1);

    if (socketCount === 0) {
      io.emit("presence:online", { userId });
    }

    // Send current online users to this client
    socket.emit("presence:list", {
      userIds: [...onlineUsers.keys()],
    });

    console.log(`User connected: ${userId}`);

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

        io.to(`user:${receiverId}`).emit(
          "message:new",
          messageData
        );

        io.to(`user:${userId}`).emit(
          "message:new",
          messageData
        );

        callback({
          success: true,
          message: messageData,
        });
      } catch (error) {
        callback({
          success: false,
          message: error.message || "Message could not be sent",
        });
      }
    });

    // Typing started
    socket.on("typing:start", ({ receiverId } = {}) => {
      if (
        !mongoose.Types.ObjectId.isValid(receiverId) ||
        receiverId === userId
      ) return;

      io.to(`user:${receiverId}`).emit("typing:start", {
        userId,
      });
    });

    // Typing stopped
    socket.on("typing:stop", ({ receiverId } = {}) => {
      if (
        !mongoose.Types.ObjectId.isValid(receiverId) ||
        receiverId === userId
      ) return;

      io.to(`user:${receiverId}`).emit("typing:stop", {
        userId,
      });
    });

    socket.on("disconnect", () => {
      const count = onlineUsers.get(userId) || 0;

      if (count <= 1) {
        onlineUsers.delete(userId);
        io.emit("presence:offline", { userId });
      } else {
        onlineUsers.set(userId, count - 1);
      }

      console.log(`User disconnected: ${userId}`);
    });
  });

  return io;
};
