
import { useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  Trash2,
  ClipboardList,
  GraduationCap,
  FileText,
  Users,
  Info,
  LoaderCircle,
  AlertCircle,
  Inbox,
  ExternalLink,
  BellRing,
  BellOff,
  Smartphone,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import {
  enablePushNotifications,
  disablePushNotifications,
} from "../lib/pushNotifications";

const typeConfig = {
  general: {
    icon: Info,
    color: "bg-gray-100 text-gray-600",
    label: "General",
  },
  task: {
    icon: ClipboardList,
    color: "bg-blue-50 text-blue-600",
    label: "Task",
  },
  exam: {
    icon: GraduationCap,
    color: "bg-purple-50 text-purple-600",
    label: "Exam",
  },
  assignment: {
    icon: FileText,
    color: "bg-orange-50 text-orange-600",
    label: "Assignment",
  },
  community: {
    icon: Users,
    color: "bg-teal-50 text-teal-600",
    label: "Community",
  },
};

function Notifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [updating, setUpdating] = useState("");
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushMessage, setPushMessage] = useState("");
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  const fetchNotifications = async () => {
    try {
      setError("");
      const response = await api.get("/notifications");
      setNotifications(response.data.notifications || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();

    const checkPushStatus = async () => {
      try {
        if (!("serviceWorker" in navigator)) return;

        const registration =
          await navigator.serviceWorker.getRegistration("/");

        const subscription =
          await registration?.pushManager?.getSubscription();

        setPushEnabled(Boolean(subscription));
      } catch (err) {
        console.error("Push status error:", err);
      }
    };

    checkPushStatus();
  }, []);

  const handleEnablePush = async () => {
    try {
      setPushLoading(true);
      setPushMessage("");
      setError("");

      const result = await enablePushNotifications();

      setPushEnabled(true);
      setPushMessage(result.message);
    } catch (err) {
      setError(err.message || "Could not enable push notifications.");
    } finally {
      setPushLoading(false);
    }
  };

  const handleDisablePush = async () => {
    try {
      setPushLoading(true);
      setPushMessage("");
      setError("");

      await disablePushNotifications();

      setPushEnabled(false);
      setPushMessage("Push notifications disabled.");
    } catch (err) {
      setError(err.message || "Could not disable push notifications.");
    } finally {
      setPushLoading(false);
    }
  };

  // TEST EMAIL + PUSH
  const handleTestDelivery = async () => {
    try {
      setTestLoading(true);
      setTestResult(null);
      setError("");

      const response = await api.post(
        "/notifications/test-delivery"
      );

      setTestResult(response.data.results);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Notification test failed."
      );
    } finally {
      setTestLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      setUpdating(id);
      await api.patch(`/notifications/${id}/read`);

      setNotifications((prev) =>
        prev.map((item) =>
          item._id === id ? { ...item, isRead: true } : item
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update notification."
      );
    } finally {
      setUpdating("");
    }
  };

  const markAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      setUpdating("all");
      await api.patch("/notifications/read-all");

      setNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true }))
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update notifications."
      );
    } finally {
      setUpdating("");
    }
  };

  const deleteNotification = async (id) => {
    try {
      setUpdating(id);
      await api.delete(`/notifications/${id}`);

      setNotifications((prev) =>
        prev.filter((item) => item._id !== id)
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to delete notification."
      );
    } finally {
      setUpdating("");
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markAsRead(notification._id);
    }

    if (notification.link) {
      navigate(notification.link);
    }
  };

  const filteredNotifications = notifications.filter(
    (notification) => {
      if (filter === "unread") return !notification.isRead;
      if (filter === "read") return notification.isRead;
      return true;
    }
  );

  const formatDate = (date) => {
    const notificationDate = new Date(date);
    const now = new Date();

    const diff = now - notificationDate;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} min ago`;
    if (hours < 24) return `${hours} hr ago`;
    if (days < 7) return `${days} days ago`;

    return notificationDate.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle
          size={32}
          className="animate-spin text-[#087e78]"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#e6f4f2] p-3 text-[#087e78]">
              <Bell size={24} />
            </div>

            <div>
              <h1 className="text-3xl font-extrabold text-gray-900">
                Notifications
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Stay updated with your academic activities.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={markAllAsRead}
          disabled={unreadCount === 0 || updating === "all"}
          className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:border-[#087e78] hover:text-[#087e78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {updating === "all" ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <CheckCheck size={17} />
          )}
          Mark all as read
        </button>
      </div>

      {/* Push notification settings */}
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#e6f4f2] p-3 text-[#087e78]">
              <Smartphone size={23} />
            </div>

            <div>
              <h2 className="font-bold text-gray-900">
                Browser Push Notifications
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Receive important Edunexa reminders even when the app is not open.
              </p>

              <div className="mt-2 flex items-center gap-2 text-xs font-semibold">
                <span
                  className={`h-2 w-2 rounded-full ${
                    pushEnabled ? "bg-green-500" : "bg-gray-400"
                  }`}
                />
                {pushEnabled ? "Enabled on this browser" : "Not enabled"}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={pushLoading}
            onClick={pushEnabled ? handleDisablePush : handleEnablePush}
            className={`flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition disabled:opacity-50 ${
              pushEnabled
                ? "bg-red-500 hover:bg-red-600"
                : "bg-[#087e78] hover:bg-[#066b66]"
            }`}
          >
            {pushLoading ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : pushEnabled ? (
              <BellOff size={17} />
            ) : (
              <BellRing size={17} />
            )}

            {pushLoading
              ? "Please wait..."
              : pushEnabled
              ? "Disable Notifications"
              : "Enable Notifications"}
          </button>
        </div>

        {pushMessage && (
          <p className="mt-3 text-sm font-medium text-green-600">
            {pushMessage}
          </p>
        )}

        {/* TEST DELIVERY */}
        <div className="mt-5 border-t border-gray-100 pt-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-bold text-gray-900">
                Test Notification Delivery
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Send a test email and browser push notification to your account.
              </p>
            </div>

            <button
              type="button"
              onClick={handleTestDelivery}
              disabled={testLoading}
              className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {testLoading ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <BellRing size={17} />
              )}

              {testLoading ? "Sending test..." : "Test Email + Push"}
            </button>
          </div>

          {testResult && (
            <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="mb-3 text-sm font-bold text-gray-800">
                Test Results
              </p>

              <div className="space-y-2 text-sm">
                <p
                  className={
                    testResult.email.success
                      ? "text-green-600"
                      : "text-red-600"
                  }
                >
                  Email:{" "}
                  {testResult.email.success
                    ? "Sent successfully"
                    : testResult.email.error || "Delivery failed"}
                </p>

                <p
                  className={
                    testResult.push.success
                      ? "text-green-600"
                      : "text-red-600"
                  }
                >
                  Push:{" "}
                  {testResult.push.success
                    ? "Sent successfully"
                    : testResult.push.error || "Delivery failed"}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total Notifications</p>
          <h2 className="mt-2 text-3xl font-bold text-gray-900">
            {notifications.length}
          </h2>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Unread</p>
          <h2 className="mt-2 text-3xl font-bold text-[#087e78]">
            {unreadCount}
          </h2>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Read</p>
          <h2 className="mt-2 text-3xl font-bold text-gray-900">
            {notifications.length - unreadCount}
          </h2>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-gray-900">All Activity</h2>
            <p className="mt-1 text-xs text-gray-400">
              {unreadCount} unread notification
              {unreadCount !== 1 ? "s" : ""}
            </p>
          </div>

          <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
            {["all", "unread", "read"].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize transition ${
                  filter === item
                    ? "bg-white text-[#087e78] shadow-sm"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div className="rounded-2xl bg-gray-100 p-5 text-gray-400">
              <Inbox size={34} />
            </div>

            <h3 className="mt-4 font-bold text-gray-800">
              {filter === "all"
                ? "No notifications yet"
                : `No ${filter} notifications`}
            </h3>

            <p className="mt-1 max-w-sm text-sm text-gray-400">
              {filter === "all"
                ? "Your updates and important activities will appear here."
                : "There are no notifications in this category."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredNotifications.map((notification) => {
              const config =
                typeConfig[notification.type] || typeConfig.general;

              const Icon = config.icon;

              return (
                <div
                  key={notification._id}
                  className={`flex gap-3 p-5 transition hover:bg-gray-50 sm:gap-4 ${
                    !notification.isRead ? "bg-[#f4fbfa]" : "bg-white"
                  }`}
                >
                  <div
                    className={`mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${config.color}`}
                  >
                    <Icon size={20} />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleNotificationClick(notification)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-gray-900">
                        {notification.title}
                      </h3>

                      {!notification.isRead && (
                        <span className="h-2 w-2 rounded-full bg-[#087e78]" />
                      )}
                    </div>

                    <p className="mt-1 text-sm leading-6 text-gray-500">
                      {notification.message}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span className="text-xs text-gray-400">
                        {formatDate(notification.createdAt)}
                      </span>

                      <span className="rounded-md bg-gray-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                        {config.label}
                      </span>

                      {notification.link && (
                        <span className="flex items-center gap-1 text-xs font-semibold text-[#087e78]">
                          View details <ExternalLink size={12} />
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="flex shrink-0 items-start gap-1">
                    {!notification.isRead && (
                      <button
                        type="button"
                        title="Mark as read"
                        disabled={updating === notification._id}
                        onClick={() => markAsRead(notification._id)}
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-[#e6f4f2] hover:text-[#087e78]"
                      >
                        <CheckCheck size={17} />
                      </button>
                    )}

                    <button
                      type="button"
                      title="Delete notification"
                      disabled={updating === notification._id}
                      onClick={() => deleteNotification(notification._id)}
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default Notifications; 