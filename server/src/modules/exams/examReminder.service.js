
import cron from "node-cron";
import { DateTime } from "luxon";

import ExamReminder from "./examReminder.model.js";
import Exam from "./exam.model.js";
import User from "../users/user.model.js";
import sendEmail from "../../config/email.js";
import sendPushNotification from "../notifications/push.service.js";

const TIMEZONE = "Asia/Kathmandu";
const OFFSETS = [72, 48, 24, 6];
const CHANNELS = ["email", "push"];

let isRunning = false;
let cronTask = null;

const getExamDateTime = (exam) => {
  const date = exam.examDate.toISOString().slice(0, 10);

  const result = DateTime.fromISO(
    `${date}T${exam.startTime}`,
    { zone: TIMEZONE }
  );

  if (!result.isValid) {
    throw new Error("Invalid exam date or time.");
  }

  return result.toUTC();
};

// SCHEDULE REMINDERS
export const scheduleExamReminders = async (exam) => {
  if (!exam || exam.status === "completed") {
    if (exam?._id) await cancelExamReminders(exam._id);
    return;
  }

  const examDateTime = getExamDateTime(exam);
  const now = DateTime.utc();

  // Cancel outdated pending or failed reminders.
  await ExamReminder.updateMany(
    {
      exam: exam._id,
      status: { $in: ["pending", "failed"] },
    },
    { $set: { status: "cancelled" } }
  );

  for (const offsetHours of OFFSETS) {
    const scheduledAt = examDateTime
      .minus({ hours: offsetHours })
      .toJSDate();

    if (DateTime.fromJSDate(scheduledAt) <= now) continue;

    for (const channel of CHANNELS) {
      const existing = await ExamReminder.findOne({
        exam: exam._id,
        channel,
        offsetHours,
      });

      // Do not resend already delivered reminders.
      if (existing?.status === "sent") continue;

      if (existing) {
        existing.user = exam.user;
        existing.scheduledAt = scheduledAt;
        existing.status = "pending";
        existing.sentAt = null;
        existing.error = "";
        await existing.save();
      } else {
        await ExamReminder.create({
          user: exam.user,
          exam: exam._id,
          channel,
          offsetHours,
          scheduledAt,
          status: "pending",
        });
      }
    }
  }

  console.log(`Reminders scheduled: ${exam.title}`);
};

// CANCEL REMINDERS
export const cancelExamReminders = async (examId) => {
  if (!examId) return;

  return ExamReminder.updateMany(
    {
      exam: examId,
      status: { $in: ["pending", "failed"] },
    },
    { $set: { status: "cancelled" } }
  );
};

// PROCESS ONE REMINDER
const processReminder = async (reminder) => {
  try {
    const [user, exam] = await Promise.all([
      User.findById(reminder.user),
      Exam.findById(reminder.exam),
    ]);

    if (!user || !exam || exam.status === "completed") {
      await ExamReminder.updateOne(
        { _id: reminder._id, status: "processing" },
        { $set: { status: "cancelled" } }
      );
      return;
    }

    const offsetText =
      reminder.offsetHours === 6
        ? "6 hours"
        : `${reminder.offsetHours / 24} days`;

    const title = `Upcoming Exam: ${exam.title}`;
    const message =
      `Your ${exam.subject} exam is scheduled in ${offsetText}.`;

    if (reminder.channel === "email") {
      await sendEmail({
        to: user.email,
        subject: title,
        html: `
          <div style="font-family:Arial,sans-serif;padding:20px;">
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
      const results = await sendPushNotification(reminder.user, {
        title,
        body: message,
        tag: `exam-${exam._id}-${reminder.offsetHours}`,
        url: "/exams",
      });

      if (!results?.length) {
        throw new Error("No active push subscriptions found.");
      }

      if (results.every((result) => result.status === "rejected")) {
        throw new Error("All push notification deliveries failed.");
      }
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

    console.log(`Reminder sent: ${reminder._id}`);
  } catch (error) {
    console.error(
      `Reminder failed (${reminder._id}):`,
      error.message
    );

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

// PROCESS DUE REMINDERS
export const processDueExamReminders = async () => {
  if (isRunning) return;

  isRunning = true;

  try {
    // Recover interrupted reminders.
    await ExamReminder.updateMany(
      {
        status: "processing",
        updatedAt: {
          $lte: new Date(Date.now() - 10 * 60 * 1000),
        },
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
        {
          returnDocument: "after",
          sort: { scheduledAt: 1 },
        }
      );

      if (!reminder) break;

      await processReminder(reminder);
    }
  } catch (error) {
    console.error("Reminder scheduler error:", error);
  } finally {
    isRunning = false;
  }
};

// START SCHEDULER
export const startExamReminderScheduler = () => {
  if (cronTask) return;

  console.log("Exam reminder scheduler started.");

  processDueExamReminders();

  cronTask = cron.schedule(
    "* * * * *",
    processDueExamReminders,
    { timezone: TIMEZONE }
  );
};
