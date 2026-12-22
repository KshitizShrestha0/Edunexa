
import api from "./api";

const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);

  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);

  return Uint8Array.from(
    [...rawData].map((char) => char.charCodeAt(0))
  );
};

export const enablePushNotifications = async () => {
  try {
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      throw new Error("Push notifications are not supported.");
    }

    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      throw new Error("Notification permission was not granted.");
    }

    const { data } = await api.get(
      "/notifications/push/public-key"
    );

    const registration = await navigator.serviceWorker.register("/sw.js");

    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(data.publicKey)
      });
    }

    await api.post("/notifications/push/subscribe", subscription);

    return {
      success: true,
      message: "Push notifications enabled successfully."
    };
  } catch (error) {
    console.error("Enable push error:", error);

    throw new Error(
      error.response?.data?.message ||
      error.message ||
      "Failed to enable push notifications."
    );
  }
};

export const disablePushNotifications = async () => {
  try {
    const registration = await navigator.serviceWorker.getRegistration("/");

    if (!registration) {
      return { success: true };
    }

    const subscription =
      await registration.pushManager.getSubscription();

    if (!subscription) {
      return { success: true };
    }

    await api.delete("/notifications/push/unsubscribe", {
      data: {
        endpoint: subscription.endpoint
      }
    });

    await subscription.unsubscribe();

    return {
      success: true,
      message: "Push notifications disabled."
    };
  } catch (error) {
    console.error("Disable push error:", error);
    throw error;
  }
};
