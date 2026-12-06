import Notification from "../models/Notification.js";
import { effectiveRole } from "../utils/roles.js";

// each role only sees the notification kinds that matter to it
const TYPES_BY_ROLE = {
  student: ["new_content", "streak_milestone", "general", "revision_reminder", "doubt"],
  faculty: ["doubt", "at_risk"],
  admin: ["doubt", "access_request", "new_student", "new_content", "at_risk"],
};
const visibleFilter = (user) => ({ user: user._id, type: { $in: TYPES_BY_ROLE[effectiveRole(user)] || TYPES_BY_ROLE.student } });

export const getMyNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find(visibleFilter(req.user))
      .sort({ createdAt: -1 })
      .limit(30)
      .populate("content", "type subject module");
    const unreadCount = await Notification.countDocuments({ ...visibleFilter(req.user), read: false });
    res.status(200).json({ success: true, notifications, unreadCount });
  } catch (error) {
    console.error("getMyNotifications error:", error);
    res.status(500).json({ success: false, message: "Failed to load notifications." });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { read: true }
    );
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update notification." });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update notifications." });
  }
};
export const deleteNotification = async (req, res) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete notification." });
  }
};

export const clearAllNotifications = async (req, res) => {
  try {
    await Notification.deleteMany({ user: req.user._id });
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to clear notifications." });
  }
};