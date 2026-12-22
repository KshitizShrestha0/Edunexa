
import { createRequire } from "node:module";
import PushSubscription from "./pushSubscription.model.js";

const require = createRequire(import.meta.url);
const webpush = require("web-push");

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT,
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

const sendPushNotification = async (userId, payload) => {
  const subscriptions = await PushSubscription.find({
    user: userId,
  });

  if (!subscriptions.length) {
    throw new Error("No active push subscriptions found.");
  }

  const results = await Promise.allSettled(
    subscriptions.map(async (item) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: item.endpoint,
            keys: item.keys,
          },
          JSON.stringify(payload)
        );

        return { success: true };
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: item._id });
        }

        throw error;
      }
    })
  );

  const successful = results.filter(
    (result) => result.status === "fulfilled"
  );

  if (!successful.length) {
    throw new Error("All push notification deliveries failed.");
  }

  return results;
};

export default sendPushNotification;
