import MistakeCard from "../models/MistakeCard.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// Finds every student with plants that need water and sends ONE reminder per day
export const sendRevisionReminders = async () => {
  try {
    const now = new Date();

    const rows = await MistakeCard.aggregate([
      { $match: { nextReviewAt: { $lte: now } } },
      {
        $group: {
          _id: "$user",
          count: { $sum: 1 },
          topics: {
            $addToSet: {
              $concat: [
                { $toUpper: { $ifNull: ["$subject", ""] } },
                " · ",
                { $ifNull: ["$module", "General"] },
              ],
            },
          },
        },
      },
    ]);

    const staff = new Set((await User.find({ isAdmin: true }).select("_id").lean()).map((u) => String(u._id)));
    for (const r of rows) {
      if (staff.has(String(r._id))) continue; // faculty/admin never get revision reminders
      const alreadySent = await Notification.exists({
        user: r._id,
        type: "revision_reminder",
        createdAt: { $gte: startOfToday() },
      });
      if (alreadySent) continue;

      const shown = r.topics.slice(0, 3).join(", ") + (r.topics.length > 3 ? "…" : "");
      await Notification.create({
        user: r._id,
        type: "revision_reminder",
        message: `🌿 ${r.count} ${r.count === 1 ? "question needs" : "questions need"} revision: ${shown}. Revise now before you forget!`,
        link: "/garden",
      });
    }

    console.log(`Revision reminders checked: ${rows.length} student(s) have due cards`);
  } catch (err) {
    console.error("sendRevisionReminders failed:", err.message);
  }
};

export const startRevisionReminders = () => {
  setTimeout(sendRevisionReminders, 10000); // shortly after the server starts
  setInterval(sendRevisionReminders, 3 * 60 * 60 * 1000); // then every 3 hours
};