
import { Router } from "express";
import mongoose from "mongoose";

import Notification from "./notification.model.js";
import PushSubscription from "./pushSubscription.model.js";
import User from "../users/user.model.js";
import { authenticate } from "../../middleware/authenticate.js";
import sendEmail from "../../config/email.js";
import sendPushNotification from "./push.service.js";

const router = Router();

// PUBLIC VAPID KEY
router.get("/push/public-key", (req, res) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;

  if (!publicKey) {
    return res.status(500).json({
      success: false,
      message: "VAPID public key is not configured",
    });
  }

  res.json({ success: true, publicKey });
});

router.use(authenticate);

// IMMEDIATE EMAIL + PUSH TEST (development only)
router.post("/test-delivery", async (req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(404).json({
      success: false,
      message: "Route not found",
    });
  }

  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const title = "Edunexa Notification Test";
    const message = "Your email and push notifications are working!";

    const [emailResult, pushResult] = await Promise.allSettled([
      sendEmail({
        to: user.email,
        subject: title,
        html: `
          <div style="font-family:Arial,sans-serif;padding:20px;">
            <h2>Edunexa Notification Test</h2>
            <p>Hello ${user.name || "Student"},</p>
            <p>${message}</p>
            <p>— Edunexa Team</p>
          </div>
        `,
      }),

      sendPushNotification(user._id, {
        title,
        body: message,
        tag: "edunexa-test",
        url: "/notifications",
      }),
    ]);

    const email = {
      success: emailResult.status === "fulfilled",
      error:
        emailResult.status === "rejected"
          ? emailResult.reason.message
          : null,
    };

    const push = {
      success:
        pushResult.status === "fulfilled" &&
        pushResult.value.some(
          (result) => result.status === "fulfilled"
        ),
      error:
        pushResult.status === "rejected"
          ? pushResult.reason.message
          : null,
    };

    return res.json({
      success: email.success || push.success,
      message: "Notification test completed",
      results: { email, push },
    });
  } catch (error) {
    console.error("Notification test error:", error);

    return res.status(500).json({
      success: false,
      message: "Notification test failed",
    });
  }
});

// SAVE PUSH SUBSCRIPTION
router.post("/push/subscribe", async (req, res) => {
  try {
    const { endpoint, keys } = req.body;

    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({
        success: false,
        message: "Invalid push subscription",
      });
    }

    const subscription = await PushSubscription.findOneAndUpdate(
      {
        user: req.user.userId,
        endpoint,
      },
      { $set: { keys } },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.status(201).json({
      success: true,
      message: "Push subscription saved",
      subscription,
    });
  } catch (error) {
    console.error("Push subscribe error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to save push subscription",
    });
  }
});

// REMOVE PUSH SUBSCRIPTION
router.delete("/push/unsubscribe", async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({
        success: false,
        message: "Subscription endpoint is required",
      });
    }

    await PushSubscription.deleteOne({
      user: req.user.userId,
      endpoint,
    });

    res.json({
      success: true,
      message: "Push subscription removed",
    });
  } catch (error) {
    console.error("Push unsubscribe error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to remove push subscription",
    });
  }
});

// GET ALL NOTIFICATIONS
router.get("/", async (req, res) => {
  try {
    const notifications = await Notification.find({
      user: req.user.userId,
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: notifications.length,
      notifications,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
    });
  }
});

// GET UNREAD COUNT
router.get("/unread-count", async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      user: req.user.userId,
      isRead: false,
    });

    res.json({ success: true, count });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to count notifications",
    });
  }
});

// MARK ONE AS READ
router.patch("/:id/read", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, user: req.user.userId },
      { $set: { isRead: true } },
      { returnDocument: "after", runValidators: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    res.json({ success: true, notification });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update notification",
    });
  }
});

// MARK ALL AS READ
router.patch("/read-all", async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { user: req.user.userId, isRead: false },
      { $set: { isRead: true } }
    );

    res.json({
      success: true,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update notifications",
    });
  }
});

// DELETE ONE NOTIFICATION
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await Notification.findOneAndDelete({
      _id: id,
      user: req.user.userId,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    res.json({
      success: true,
      message: "Notification deleted",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete notification",
    });
  }
});

export default router;
