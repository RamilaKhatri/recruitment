import { prisma } from "../config/database.js";

const notificationFilters = {
  all: {},
  unread: { isRead: false },
  applications: { type: { startsWith: "APPLICATION_" } },
  interviews: { type: { startsWith: "INTERVIEW_" } },
  offers: { type: { startsWith: "OFFER_" } },
  onboarding: { type: { startsWith: "ONBOARDING_" } },
  candidates: { type: { startsWith: "HR_CANDIDATE_" } }
};

const parsePositiveInt = (value, fallback, max) => {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) return fallback;

  return Math.min(parsed, max);
};

export const getNotifications = async (req, res) => {
  try {
    const page = parsePositiveInt(req.query.page, 1, 100000);
    const limit = parsePositiveInt(req.query.limit, 10, 100);
    const filter = notificationFilters[req.query.filter] ? req.query.filter : "all";
    const skip = (page - 1) * limit;
    const where = {
      userId: req.user.id,
      ...notificationFilters[filter]
    };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId: req.user.id, isRead: false }
      })
    ]);

    return res.status(200).json({
      success: true,
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        hasMore: skip + notifications.length < total
      }
    });
  } catch (error) {
    console.error("Get notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve notifications."
    });
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await prisma.notification.count({
      where: { userId: req.user.id, isRead: false }
    });

    return res.status(200).json({
      success: true,
      unreadCount
    });
  } catch (error) {
    console.error("Get unread notification count error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve unread notification count."
    });
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const updated = await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: { isRead: true }
    });

    if (!updated.count) {
      return res.status(404).json({
        success: false,
        message: "Notification not found."
      });
    }

    const notification = await prisma.notification.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      notification
    });
  } catch (error) {
    console.error("Mark notification as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to mark notification as read."
    });
  }
};

export const markAllNotificationsAsRead = async (req, res) => {
  try {
    const updated = await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true }
    });

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      updatedCount: updated.count
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to mark all notifications as read."
    });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const deleted = await prisma.notification.deleteMany({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!deleted.count) {
      return res.status(404).json({
        success: false,
        message: "Notification not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification deleted."
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete notification."
    });
  }
};
