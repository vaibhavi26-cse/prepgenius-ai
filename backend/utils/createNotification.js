import Notification from "../models/Notification.js";
import User from "../models/User.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";

export const notifyUser = async (userId, { type, message, link = "" }) => {
  try {
    await Notification.create({ user: userId, type, message, link });
  } catch (err) {
    console.error("notifyUser error:", err);
  }
};
export const notifyAllUsers = async ({ type, message, link, contentId = null }) => {
  try {
    const users = await User.find({}).select("_id");
    console.log(`👥 Found ${users.length} users to notify`);
    if (!users.length) return;
    const docs = users.map((u) => ({ user: u._id, type, message, link, content: contentId }));
    const result = await Notification.insertMany(docs);
    console.log(`✅ Inserted ${result.length} notifications`);
  } catch (err) {
    console.error("notifyAllUsers error:", err);
  }
};
const TYPE_LABELS = {
  note: "note",
  pdf: "PDF",
  resource: "resource",
  quiz: "quiz",
  mcq: "MCQ set",
  interviewQuestion: "interview question",
  mockTest: "mock test",
  video: "video tutorial",
  dsaProblem: "DSA problem",
  resumeTemplate: "resume template",
  companyQuestion: "company question",
  codingChallenge: "coding challenge",
};

// Notify ONLY students enrolled in the course the content belongs to
export const notifyEnrolledStudents = async ({ content }) => {
  try {
    let userIds = [];
    let where = "";

    if (content.subject === "placement") {
      const users = await User.find({ isAdmin: { $ne: true } }).select("_id");
      userIds = users.map((u) => u._id);
      where = "Placement Hub";
    } else {
      const course = await Course.findOne({ slug: content.subject });
      if (!course || !course.isPublished) return; // draft course = no notification
      const enrollments = await Enrollment.find({ course: course._id }).select("user");
      userIds = enrollments.map((e) => e.user);
      where = course.title;
    }
    if (!userIds.length) return;

    const label = TYPE_LABELS[content.type] || "content";
    const title = content.title || (content.question || "").slice(0, 60);
    const message = `📢 New ${label} uploaded today in ${where}${title ? `: ${title}` : ""}`;

    await Notification.insertMany(
      userIds.map((u) => ({
        user: u,
        type: "new_content",
        message,
        link: "/learning",
        content: content._id,
      }))
    );
    console.log(`✅ Notified ${userIds.length} enrolled students (${where})`);
  } catch (err) {
    console.error("notifyEnrolledStudents error:", err);
  }
};