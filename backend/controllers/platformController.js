import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Course from "../models/Course.js";
import Content from "../models/Content.js";
import Enrollment from "../models/Enrollment.js";
import Doubt from "../models/Doubt.js";
import QuizAttempt from "../models/QuizAttempt.js";
import MockTestAttempt from "../models/MockTestAttempt.js";
import GameAttempt from "../models/GameAttempt.js";
import GameQuestion from "../models/GameQuestion.js";
import { effectiveRole } from "../utils/roles.js";
import sendEmail from "../utils/sendEmail.js";

const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
const view = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  role: effectiveRole(u),
  approved: u.approved !== false,
  active: u.active !== false,
  department: u.department || "",
  college: u.college || "",
  createdAt: u.createdAt,
});

// GET /api/platform/stats  - numbers for the admin home page
export const getStats = async (req, res) => {
  try {
    const since = new Date(Date.now() - 14 * 86400000);
    const [users, courses, contentByType, enrollments, doubtsByStatus, quizCount, mockCount, gameCount, gameQs, recentUsers, topCourses] =
      await Promise.all([
        User.find().select("role isAdmin approved active createdAt").lean(),
        Course.countDocuments(),
        Content.aggregate([{ $group: { _id: "$type", n: { $sum: 1 } } }]),
        Enrollment.countDocuments(),
        Doubt.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
        QuizAttempt.countDocuments(),
        MockTestAttempt.countDocuments(),
        GameAttempt.countDocuments(),
        GameQuestion.countDocuments({ active: true }),
        User.find({ createdAt: { $gte: since } }).select("createdAt").lean(),
        Enrollment.aggregate([
          { $group: { _id: "$course", n: { $sum: 1 } } },
          { $sort: { n: -1 } },
          { $limit: 5 },
          { $lookup: { from: "courses", localField: "_id", foreignField: "_id", as: "c" } },
          { $project: { n: 1, title: { $arrayElemAt: ["$c.title", 0] } } },
        ]),
      ]);

    const roles = { student: 0, faculty: 0, admin: 0 };
    let pending = 0;
    let deactivated = 0;
    users.forEach((u) => {
      const r = effectiveRole(u);
      roles[r] += 1;
      if (r === "faculty" && u.approved === false) pending += 1;
      if (u.active === false) deactivated += 1;
    });

    // signups per day for the last 14 days (zeros included)
    const series = {};
    for (let i = 13; i >= 0; i--) series[dayKey(Date.now() - i * 86400000)] = 0;
    recentUsers.forEach((u) => {
      const k = dayKey(u.createdAt);
      if (k in series) series[k] += 1;
    });

    const pick = (arr, key) => arr.find((x) => x._id === key)?.n || 0;
    res.json({
      success: true,
      users: { ...roles, total: users.length, pendingFaculty: pending, deactivated },
      courses,
      enrollments,
      content: Object.fromEntries(contentByType.map((c) => [c._id, c.n])),
      doubts: { open: pick(doubtsByStatus, "open"), resolved: pick(doubtsByStatus, "resolved") },
      activity: { quizAttempts: quizCount, mockAttempts: mockCount, gamePlays: gameCount, gameQuestions: gameQs },
      signups: Object.entries(series).map(([date, n]) => ({ date, n })),
      topCourses: topCourses.map((c) => ({ title: c.title || "Deleted course", enrolled: c.n })),
    });
  } catch (error) {
    console.error("getStats error:", error);
    res.status(500).json({ success: false, message: "Could not load platform stats." });
  }
};

// GET /api/platform/users?role=&status=&q=
export const listUsers = async (req, res) => {
  try {
    const { role, status, q } = req.query;
    const filter = {};
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { email: rx }];
    }
    const users = await User.find(filter).select("-password -resetPasswordToken -resetPasswordExpire").sort({ createdAt: -1 }).limit(500).lean();
    let list = users.map(view);
    if (role) list = list.filter((u) => u.role === role);
    if (status === "pending") list = list.filter((u) => u.role === "faculty" && !u.approved);
    if (status === "inactive") list = list.filter((u) => !u.active);
    res.json({ success: true, users: list });
  } catch (error) {
    console.error("listUsers error:", error);
    res.status(500).json({ success: false, message: "Could not load users." });
  }
};

// PATCH /api/platform/users/:id  { approved?, active?, role? }
export const updateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    const self = user._id.toString() === req.user._id.toString();
    const { approved, active, role } = req.body;

    if (self && (active === false || (role && role !== "admin"))) {
      return res.status(400).json({ success: false, message: "You cannot deactivate or demote your own admin account." });
    }
    const wasApproved = user.approved !== false;
    if (typeof approved === "boolean") user.approved = approved;
    if (typeof active === "boolean") user.active = active;
    if (role) {
      if (!["student", "faculty", "admin"].includes(role)) return res.status(400).json({ success: false, message: "Invalid role." });
      user.role = role;
      user.isAdmin = role !== "student"; // faculty + admin can open the faculty console
      if (role !== "faculty") user.approved = true;
    }
    await user.save();

    // a faculty request was just approved -> tell the faculty member by e-mail from PrepGenius
    let emailSent = false;
    if (user.role === "faculty" && !wasApproved && user.approved === true && !user.isDemo && process.env.BREVO_API_KEY) {
      try {
        const loginUrl = `${process.env.FRONTEND_URL || "http://localhost:5173"}/login`;
        await sendEmail({
          to: user.email,
          subject: "Your PrepGenius AI faculty account is approved",
          html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#12263f">
            <h2 style="color:#1d6fe8">Welcome to PrepGenius AI, ${user.name}!</h2>
            <p>Your faculty request has been <b>approved</b> by the platform admin. You can now sign in and:</p>
            <ul><li>upload notes, quizzes, mock tests and videos for your courses</li><li>answer student doubts</li><li>see which students need help</li></ul>
            <p><a href="${loginUrl}" style="display:inline-block;background:#1d6fe8;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Sign in as Faculty</a></p>
            <p style="font-size:12px;color:#6b7c93">If you did not request a faculty account, you can ignore this e-mail.</p></div>`,
        });
        emailSent = true;
      } catch (e) {
        console.error("approval e-mail failed:", e.message);
      }
    }
    res.json({ success: true, user: view(user), emailSent });
  } catch (error) {
    console.error("updateUser error:", error);
    res.status(500).json({ success: false, message: "Could not update the user." });
  }
};

// POST /api/platform/users  - admin creates a faculty/admin/student account directly
export const createUser = async (req, res) => {
  try {
    const { name, email, password, role = "faculty", department = "" } = req.body;
    if (!name || !email || !password) return res.status(400).json({ success: false, message: "Name, email and password are required." });
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
    if (!["student", "faculty", "admin"].includes(role)) return res.status(400).json({ success: false, message: "Invalid role." });
    if (await User.findOne({ email: email.toLowerCase().trim() })) {
      return res.status(400).json({ success: false, message: "Email already registered." });
    }
    const hashed = await bcrypt.hash(password, await bcrypt.genSalt(10));
    const user = await User.create({
      name,
      email,
      password: hashed,
      role,
      isAdmin: role !== "student",
      approved: true,
      department,
    });
    res.status(201).json({ success: true, user: view(user) });
  } catch (error) {
    console.error("createUser error:", error);
    res.status(500).json({ success: false, message: "Could not create the user." });
  }
};
