import cron from "node-cron";
import ExamReminder from "./examReminder.model.js";
import Exam from "./exam.model.js";
import User from "../users/user.model.js";
import sendEmail from "../../config/email.js";
import sendPushNotification from "../notifications/push.service.js";

let isRunning = false;

const processReminder = async (reminder) => {
  try {
    const [user, exam] = await Promise.all([
      User.findById(reminder.user),
      Exam.findById(reminder.exam),
    ]);

    if (!user || !exam) {
      throw new Error("User or exam not found.");
    }

    const offsetText =
      reminder.offsetHours === 6
        ? "6 hours"
        : `${reminder.offsetHours / 24} days`;

    const title = `Upcoming Exam: ${exam.title}`;
    const message = `Your ${exam.subject} exam is scheduled in ${offsetText}.`;

    if (reminder.channel === "email") {
      await sendEmail({
        to: user.email,
        subject: title,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2>Edunexa Exam Reminder</h2>
            <p>Hello ${user.name || "Student"},</p>
            <p>${message}</p>
            <p><strong>Exam:</strong> ${exam.title}</p>
            <p><strong>Subject:</strong> ${exam.subject}</p>
            <p><strong>Date:</strong> ${exam.examDate.toISOString().slice(0, 10)}</p>
            <p><strong>Time:</strong> ${exam.startTime}</p>
            <p><strong>Location:</strong> ${exam.location || "Not specified"}</p>
            <p>Prepare well!</p>
            <p>— Edunexa Team</p>
          </div>
        `,
      });
    }

    if (reminder.channel === "push") {
      await sendPushNotification(reminder.user, {
        title,
        body: message,
        tag: `exam-${exam._id}-${reminder.offsetHours}`,
        url: "/exams",
      });
    }

    await ExamReminder.updateOne(
      { _id: reminder._id, status: "processing" },
      {
        $set: {
          status: "sent",
          sentAt: new Date(),
          error: "",
        },
      }
    );
  } catch (error) {
    console.error(`Exam reminder failed (${reminder._id}):`, error);

    await ExamReminder.updateOne(
      { _id: reminder._id, status: "processing" },
      {
        $set: {
          status: "failed",
          error: error.message,
        },
      }
    );
  }
};

export const processDueExamReminders = async () => {
  if (isRunning) return;

  isRunning = true;

  try {
    // Recover reminders interrupted by a server restart.
    await ExamReminder.updateMany(
      {
        status: "processing",
        updatedAt: { $lte: new Date(Date.now() - 10 * 60 * 1000) },
      },
      { $set: { status: "pending" } }
    );

    while (true) {
      const reminder = await ExamReminder.findOneAndUpdate(
        {
          status: "pending",
          scheduledAt: { $lte: new Date() },
        },
        { $set: { status: "processing" } },
        { new: true, sort: { scheduledAt: 1 } }
      );

      if (!reminder) break;

      await processReminder(reminder);
    }
  } catch (error) {
    console.error("Exam reminder scheduler error:", error);
  } finally {
    isRunning = false;
  }
};

export const startExamReminderScheduler = () => {
  console.log("Exam reminder scheduler started.");

  // Process reminders immediately after startup.
  processDueExamReminders();

  // Check for due reminders every minute.
  cron.schedule("* * * * *", processDueExamReminders);
};