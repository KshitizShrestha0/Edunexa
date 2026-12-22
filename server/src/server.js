
import "dotenv/config";
import { createServer } from "http";

import app from "./app.js";
import connectDatabase from "./config/database.js";
import { initializeSocket } from "./socket/socket.js";
import { startExamReminderScheduler } from "./modules/exams/examReminder.service.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDatabase();

    const httpServer = createServer(app);

    initializeSocket(httpServer);

    httpServer.listen(PORT, () => {
      console.log(`Edunexa API running on port ${PORT}`);
      console.log("Socket.IO server initialized");

      startExamReminderScheduler();
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
