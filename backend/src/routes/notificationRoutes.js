import express from "express";

import {
  deleteNotification,
  getNotifications,
  getUnreadCount,
  markAllNotificationsAsRead,
  markNotificationAsRead
} from "../controllers/notificationController.js";
import {
  authorize,
  protect
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("CANDIDATE"));

router.get("/", getNotifications);
router.get("/unread-count", getUnreadCount);
router.patch("/read-all", markAllNotificationsAsRead);
router.patch("/:id/read", markNotificationAsRead);
router.delete("/:id", deleteNotification);

export default router;
