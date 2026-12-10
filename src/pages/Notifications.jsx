
import { useCallback, useEffect, useMemo, useState } from "react";
import StudentNavbar from "../components/StudentNavbar";
import {
  Bell,
  Inbox,
  CheckCheck,
  Trash2,
  MessageCircle,
  CalendarDays,
  Star,
  BellRing,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api/notifications";

function formatDate(dateString) {
  if (!dateString) return "";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getNotificationIcon(type = "") {
  const value = type.toLowerCase();

  if (value.includes("message")) return MessageCircle;
  if (value.includes("session")) return CalendarDays;
  if (value.includes("review")) return Star;
  if (value.includes("request") || value.includes("exchange")) {
    return BellRing;
  }

  return Bell;
}

function Notifications() {
  const token = localStorage.getItem("access_token");

  const [notifications, setNotifications] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const fetchNotifications = useCallback(async () => {
    if (!token) {
      setError("Please log in to view your notifications.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/`, { headers });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load notifications.");
      }

      setNotifications(data.notifications || []);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Refresh notifications periodically.
  useEffect(() => {
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  const displayedNotifications = useMemo(() => {
    if (activeTab === "unread") {
      return notifications.filter((item) => !item.is_read);
    }

    return notifications;
  }, [notifications, activeTab]);

  const markAsRead = async (notificationId) => {
    setUpdatingId(notificationId);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/${notificationId}/read`,
        {
          method: "PATCH",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update notification.");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId
            ? { ...item, is_read: true }
            : item
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const markAllAsRead = async () => {
    if (unreadCount === 0) return;

    setMarkingAll(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/read-all`, {
        method: "PATCH",
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to mark all as read.");
      }

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, is_read: true }))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setMarkingAll(false);
    }
  };

  const deleteNotification = async (notificationId) => {
    setUpdatingId(notificationId);
    setError("");

    try {
      const response = await fetch(`${API_URL}/${notificationId}`, {
        method: "DELETE",
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete notification.");
      }

      setNotifications((previous) =>
        previous.filter((item) => item.id !== notificationId)
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <>
      <StudentNavbar />

      <div className="min-h-screen bg-slate-50">
        <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
          {/* Page heading */}
          <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="mb-2 text-sm font-semibold text-violet-600">
                STAY UPDATED
              </p>

              <h1 className="text-3xl font-black text-slate-900">
                Notifications
              </h1>

              <p className="mt-2 text-slate-500">
                Keep track of your skill exchanges, sessions and messages.
              </p>
            </div>

            <button
              type="button"
              onClick={markAllAsRead}
              disabled={unreadCount === 0 || markingAll}
              className="flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-5 py-3 text-sm font-semibold text-violet-600 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {markingAll ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <CheckCheck size={18} />
              )}
              Mark all as read
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {/* Statistics */}
          <div className="mb-8 grid gap-5 md:grid-cols-2">
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
                <Bell size={25} />
              </div>

              <div>
                <p className="text-sm text-slate-500">Total Notifications</p>
                <p className="mt-1 text-3xl font-black text-slate-900">
                  {notifications.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
                <Inbox size={25} />
              </div>

              <div>
                <p className="text-sm text-slate-500">Unread Notifications</p>
                <p className="mt-1 text-3xl font-black text-slate-900">
                  {unreadCount}
                </p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mb-6 inline-flex rounded-xl bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`rounded-lg px-5 py-3 text-sm font-semibold transition ${
                activeTab === "all"
                  ? "bg-white text-violet-700 shadow-sm"
                  : "text-slate-600 hover:text-violet-700"
              }`}
            >
              All ({notifications.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("unread")}
              className={`rounded-lg px-5 py-3 text-sm font-semibold transition ${
                activeTab === "unread"
                  ? "bg-white text-violet-700 shadow-sm"
                  : "text-slate-600 hover:text-violet-700"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {/* Notification list */}
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-slate-500">
              <LoaderCircle className="mx-auto mb-3 animate-spin" size={28} />
              Loading notifications...
            </div>
          ) : displayedNotifications.length === 0 ? (
            <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <Bell size={36} />
              </div>

              <h2 className="text-xl font-bold text-slate-800">
                {activeTab === "unread"
                  ? "You're All Caught Up!"
                  : "No Notifications Yet"}
              </h2>

              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                {activeTab === "unread"
                  ? "You don't have any unread notifications."
                  : "Your notifications will appear here when there are updates to your skill exchanges and sessions."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedNotifications.map((notification) => {
                const Icon = getNotificationIcon(notification.type);
                const isUpdating = updatingId === notification.id;

                return (
                  <article
                    key={notification.id}
                    className={`flex flex-col gap-4 rounded-2xl border p-5 transition sm:flex-row sm:items-start ${
                      notification.is_read
                        ? "border-slate-200 bg-white"
                        : "border-violet-200 bg-violet-50/50"
                    }`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        notification.is_read
                          ? "bg-slate-100 text-slate-500"
                          : "bg-violet-100 text-violet-600"
                      }`}
                    >
                      <Icon size={22} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">
                          {notification.title}
                        </h3>

                        {!notification.is_read && (
                          <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
                        )}
                      </div>

                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                        {notification.message}
                      </p>

                      <p className="mt-2 text-xs text-slate-400">
                        {formatDate(notification.created_at)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                      {!notification.is_read && (
                        <button
                          type="button"
                          onClick={() => markAsRead(notification.id)}
                          disabled={isUpdating}
                          title="Mark as read"
                          className="rounded-lg p-2 text-violet-600 transition hover:bg-violet-100 disabled:opacity-50"
                        >
                          <CheckCheck size={19} />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => deleteNotification(notification.id)}
                        disabled={isUpdating}
                        title="Delete notification"
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        {isUpdating ? (
                          <LoaderCircle size={19} className="animate-spin" />
                        ) : (
                          <Trash2 size={19} />
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </>
  );
}

export default Notifications;
