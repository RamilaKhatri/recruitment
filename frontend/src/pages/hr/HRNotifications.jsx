import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api, { getErrorMessage } from "../../utils/api";
import StateMessage from "../../components/hr/StateMessage";
import { formatDateTime } from "../../constants/hr";

const filters = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "applications", label: "Applications" },
  { id: "offers", label: "Offers" },
  { id: "onboarding", label: "Onboarding" },
  { id: "candidates", label: "Candidates" }
];

const primaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const groupFor = (type) => {
  const value = String(type || "");

  if (value.includes("ONBOARDING")) return "Onboarding";
  if (value.includes("OFFER")) return "Offer";
  if (value.includes("APPLICATION")) return "Application";
  if (value.includes("CANDIDATE")) return "Candidate";
  return "Update";
};

const typeLabel = (type) =>
  String(type || "UPDATE")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const targetFor = (notification) => {
  const type = String(notification.type || "");
  const id = notification.relatedEntityId || notification.relatedApplicationId;

  if (type.includes("ONBOARDING")) {
    return id ? `/hr/onboarding/${encodeURIComponent(id)}` : "/hr/onboarding";
  }

  if (type.includes("OFFER")) {
    return `/hr/offers?offer=${encodeURIComponent(id || "")}`;
  }

  if (type.includes("CANDIDATE")) return "/hr/applications";

  if (type.includes("APPLICATION")) {
    return id ? `/hr/applications/${encodeURIComponent(id)}` : "/hr/applications";
  }

  return "/hr/dashboard";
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

function HRNotifications() {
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
        const response = await api.get("/hr/notifications", {
          params: { filter, page: targetPage, limit: 10 }
        });
        const items = response.data.notifications || [];

        setNotifications((current) => (replace ? items : [...current, ...items]));
        setPage(targetPage);
        setHasMore(Boolean(response.data.pagination?.hasMore));
        setUnreadCount(response.data.unreadCount || 0);
      } catch (requestError) {
        setError(
          getErrorMessage(requestError, "Unable to load HR notifications.")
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
    window.dispatchEvent(new Event("hr-notifications-changed"));
  };

  const handleMarkRead = async (notification) => {
    if (notification.isRead) return;

    setActionId(notification.id);

    try {
      await api.patch(`/hr/notifications/${notification.id}/read`);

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
      await api.patch("/hr/notifications/read-all");

      setNotifications((current) =>
        current.map((notification) => ({ ...notification, isRead: true }))
      );
      setUnreadCount(0);
      setError("");
      notifyBell();

      if (filter === "unread") await loadPage(1, true);
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Unable to mark all notifications as read.")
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
                {groupFor(notification.type)}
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
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                notification.isRead
                  ? "bg-slate-100 text-slate-600"
                  : "bg-indigo-100 text-indigo-700"
              }`}
            >
              {notification.isRead ? "Read" : "Unread"}
            </span>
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
              HR workspace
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
          message="Please wait while we fetch your latest HR updates."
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
                message="Candidate registration, application, offer and onboarding updates will appear here."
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

export default HRNotifications;
