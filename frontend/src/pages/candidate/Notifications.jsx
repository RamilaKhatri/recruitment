import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import { formatDateTime } from "../../constants/hr";
import StateMessage from "../../components/hr/StateMessage";

const filters = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "applications", label: "Applications" },
  { id: "interviews", label: "Interviews" },
  { id: "offers", label: "Offers" }
];

const primaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const groupFor = (type) => {
  if (String(type || "").startsWith("APPLICATION_")) return "Application";
  if (String(type || "").startsWith("INTERVIEW_")) return "Interview";
  if (String(type || "").startsWith("OFFER_")) return "Offer";
  return "Update";
};

const typeLabel = (type) =>
  String(type || "UPDATE")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const targetFor = (notification) => {
  const id = notification.relatedEntityId || notification.relatedApplicationId;
  const group = groupFor(notification.type);

  if (group === "Interview") return `/my-interviews?interview=${encodeURIComponent(id || "")}`;
  if (group === "Offer") return `/my-offers?offer=${encodeURIComponent(id || "")}`;

  return `/my-applications?application=${encodeURIComponent(id || "")}`;
};

const relativeTime = (value) => {
  if (!value) return "";

  const timestamp = new Date(value).getTime();

  if (Number.isNaN(timestamp)) return "";

  const difference = Date.now() - timestamp;
  const minutes = Math.floor(difference / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${days}d ago`;

  return formatDateTime(value);
};

function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState("");

  const loadPage = useCallback(
    async (targetPage = 1, replace = false) => {
      if (targetPage === 1) setLoading(true);
      else setLoadingMore(true);

      setError("");

      try {
        const response = await api.get("/notifications", {
          params: { filter, page: targetPage, limit: 10 }
        });
        const items = response.data.notifications || [];

        setNotifications((current) =>
          replace ? items : [...current, ...items]
        );
        setPage(targetPage);
        setHasMore(Boolean(response.data.pagination?.hasMore));
        setUnreadCount(response.data.unreadCount || 0);
      } catch (requestError) {
        setError(
          getErrorMessage(requestError, "Unable to load your notifications.")
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filter]
  );

  useEffect(() => {
    queueMicrotask(() => {
      loadPage(1, true);
    });
  }, [loadPage]);

  const notifyBell = () => {
    window.dispatchEvent(new Event("notifications-changed"));
  };

  const handleMarkRead = async (notification) => {
    if (notification.isRead) return;

    setActionId(notification.id);

    try {
      await api.patch(`/notifications/${notification.id}/read`);

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((current) => Math.max(0, current - 1));
      notifyBell();
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to mark this notification as read.")
      );
    } finally {
      setActionId("");
    }
  };

  const handleMarkAllRead = async () => {
    setActionId("all");

    try {
      const response = await api.patch("/notifications/read-all");

      setNotifications((current) =>
        current.map((notification) => ({ ...notification, isRead: true }))
      );
      setUnreadCount(0);
      setError("");
      notifyBell();

      if (filter === "unread") {
        await loadPage(1, true);
      }

      return response;
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to mark all notifications as read.")
      );
    } finally {
      setActionId("");
    }
  };

  const handleDelete = async (notification) => {
    if (!window.confirm("Delete this notification?")) return;

    setActionId(notification.id);

    try {
      await api.delete(`/notifications/${notification.id}`);

      setNotifications((current) =>
        current.filter((item) => item.id !== notification.id)
      );

      if (!notification.isRead) {
        setUnreadCount((current) => Math.max(0, current - 1));
      }

      notifyBell();
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to delete this notification.")
      );
    } finally {
      setActionId("");
    }
  };

  const handleOpen = async (notification) => {
    await handleMarkRead(notification);
    navigate(targetFor(notification));
  };

  const renderNotification = (notification) => {
    const group = groupFor(notification.type);
    const busy = actionId === notification.id;

    return (
      <article
        key={notification.id}
        role="button"
        tabIndex={0}
        onClick={() => handleOpen(notification)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleOpen(notification);
          }
        }}
        className={`cursor-pointer rounded-xl bg-white p-5 shadow-sm ring-1 transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
          notification.isRead
            ? "ring-slate-200"
            : "bg-indigo-50/40 ring-indigo-200"
        }`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {!notification.isRead && (
                <span
                  className="h-2 w-2 rounded-full bg-indigo-600"
                  aria-label="Unread"
                />
              )}
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                {group}
              </span>
              <span className="text-xs text-slate-400">
                {relativeTime(notification.createdAt)}
              </span>
            </div>
            <h2 className="mt-2 text-base font-semibold text-slate-900">
              {notification.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{notification.message}</p>
            <p className="mt-2 text-xs text-slate-400">
              {typeLabel(notification.type)} · {formatDateTime(notification.createdAt)}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {!notification.isRead && (
              <button
                type="button"
                disabled={busy}
                onClick={(event) => {
                  event.stopPropagation();
                  handleMarkRead(notification);
                }}
                className={secondaryButtonClassName}
              >
                {busy ? "Saving..." : "Mark read"}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={(event) => {
                event.stopPropagation();
                handleDelete(notification);
              }}
              className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Delete
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Candidate portal
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">
              Notification Center
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {unreadCount
                ? `You have ${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}.`
                : "You are all caught up."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={!unreadCount || actionId === "all"}
            className={primaryButtonClassName}
          >
            {actionId === "all" ? "Updating..." : "Mark all as read"}
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                filter === item.id
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <StateMessage
          variant="error"
          title="Unable to load notifications"
          message={error}
          action={
            <button
              type="button"
              onClick={() => loadPage(1, true)}
              className={secondaryButtonClassName}
            >
              Try again
            </button>
          }
        />
      )}

      {loading ? (
        <StateMessage
          variant="loading"
          title="Loading notifications"
          message="Please wait while we fetch your latest updates."
        />
      ) : (
        <>
          {notifications.length ? (
            <div className="space-y-4">{notifications.map(renderNotification)}</div>
          ) : (
            !error && (
              <StateMessage
                variant="empty"
                title="No notifications yet"
                message="Application, interview, and offer updates will appear here."
              />
            )
          )}

          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => loadPage(page + 1)}
                disabled={loadingMore}
                className={secondaryButtonClassName}
              >
                {loadingMore ? "Loading..." : "Load more"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Notifications;
