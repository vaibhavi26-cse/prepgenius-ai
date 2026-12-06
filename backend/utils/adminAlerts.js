import User from "../models/User.js";
import Notification from "../models/Notification.js";
import sendEmail from "./sendEmail.js";

// Tell the platform admin(s) that a person needs their attention
// (faculty asking for access, a new student joining).
// Always makes an in-app notification; also sends an e-mail when `email` is true
// and the mail service key is set. Never throws, so signup/login never break because of it.
export const alertAdmins = async ({ type, message, link = "/admin/users", email = false, subject = "PrepGenius alert", dedupeHours = 0 }) => {
  try {
    const admins = await User.find({ $or: [{ role: "admin" }, { role: { $exists: false }, isAdmin: true }] }).select("_id email name").lean();
    if (!admins.length) { console.warn("alertAdmins: no admin account found, nothing sent"); return; }

    for (const a of admins) {
      if (dedupeHours > 0) {
        const since = new Date(Date.now() - dedupeHours * 3600 * 1000);
        if (await Notification.exists({ user: a._id, type, message, createdAt: { $gte: since } })) continue;
      }
      await Notification.create({ user: a._id, type, message, link });

      if (email && process.env.BREVO_API_KEY && a.email) {
        sendEmail({
          to: a.email,
          subject,
          html: `<div style="font-family:Arial,sans-serif"><h3>${subject}</h3><p>${message}</p><p>Open the Admin Console → Users &amp; roles to review it.</p></div>`,
        }).catch((e) => console.error("admin mail failed:", e.message));
      }
    }
  } catch (err) {
    console.error("alertAdmins error:", err.message);
  }
};
