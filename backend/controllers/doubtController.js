import Doubt from "../models/Doubt.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { evaluateAll } from "../services/studentEvaluator.js";
import { alertAdmins } from "../utils/adminAlerts.js";
import { teachingSlugs, canTeach, staffFor } from "../utils/scope.js";

const same = (a, b) => a && b && a.toString() === b.toString();

// who is this user in this doubt?  student (asker) | mentor | faculty
const roleIn = async (doubt, user) => {
  if (user.isAdmin) {
    // faculty only handle doubts of the courses they teach; admin handles all
    return canTeach(await teachingSlugs(user), doubt.subject) ? "faculty" : null;
  }
  if (same(doubt.student?._id || doubt.student, user._id)) return "student";
  if (same(doubt.mentor?._id || doubt.mentor, user._id)) return "mentor";
  return null;
};

const notifyMany = async (userIds, message) => {
  const ids = [...new Set(userIds.filter(Boolean).map(String))];
  if (!ids.length) return;
  await Notification.insertMany(ids.map((u) => ({ user: u, type: "doubt", message, link: "/doubts" })));
};



// Student: ask a new doubt
export const createDoubt = async (req, res) => {
  try {
    const { subject, topic, title, text } = req.body;
    if (!subject || !title?.trim() || !text?.trim()) {
      return res.status(400).json({ success: false, message: "Course, title and question are required." });
    }
    const doubt = await Doubt.create({
      student: req.user._id,
      subject,
      topic: topic || "",
      title: title.trim(),
      messages: [{ sender: req.user._id, senderRole: "student", text: text.trim() }],
    });
    await notifyMany(await staffFor(doubt.subject), `New doubt from ${req.user.name}: "${doubt.title}"`);
    // the admin is told about every new doubt as well
    await alertAdmins({ type: "doubt", message: `New doubt in ${doubt.subject.toUpperCase()} from ${req.user.name}: "${doubt.title}"`, link: "/admin/doubts" });
    res.status(201).json({ success: true, doubt });
  } catch (error) {
    console.error("createDoubt error:", error);
    res.status(500).json({ success: false, message: "Could not post your doubt." });
  }
};

// Student: my doubts / Faculty: all doubts (optional ?status= & ?subject=)
export const listDoubts = async (req, res) => {
  try {
    const filter = {};
    if (!req.user.isAdmin) filter.$or = [{ student: req.user._id }, { mentor: req.user._id }];
    if (req.query.status) filter.status = req.query.status;
    if (req.query.subject) filter.subject = req.query.subject;
    if (req.user.isAdmin) {
      const teach = await teachingSlugs(req.user); // faculty: only their courses' doubts
      if (teach !== null) {
        filter.subject = req.query.subject ? (teach.includes(req.query.subject) ? req.query.subject : "__none__") : { $in: teach };
      }
    }

    const doubts = await Doubt.find(filter)
      .sort({ lastMessageAt: -1 })
      .populate("student", "name email")
      .populate("mentor", "name")
      .lean();

    const list = doubts.map((d) => {
      const last = d.messages[d.messages.length - 1];
      return {
        _id: d._id,
        student: d.student,
        mentor: d.mentor || null,
        viewerRole: req.user.isAdmin ? "faculty" : same(d.student._id, req.user._id) ? "student" : "mentor",
        subject: d.subject,
        topic: d.topic,
        title: d.title,
        status: d.status,
        replies: d.messages.length - 1,
        lastMessage: last?.text?.slice(0, 90) || "",
        lastSender: last?.senderRole,
        lastMessageAt: d.lastMessageAt,
        createdAt: d.createdAt,
      };
    });
    res.json({ success: true, doubts: list });
  } catch (error) {
    console.error("listDoubts error:", error);
    res.status(500).json({ success: false, message: "Could not load doubts." });
  }
};

// One doubt with the full chat
export const getDoubt = async (req, res) => {
  try {
    const doubt = await Doubt.findById(req.params.id)
      .populate("student", "name email")
      .populate("mentor", "name email")
      .populate("messages.sender", "name");
    if (!doubt) return res.status(404).json({ success: false, message: "Doubt not found." });
    const role = await roleIn(doubt, req.user);
    if (!role) return res.status(403).json({ success: false, message: "Not allowed." });
    res.json({ success: true, doubt, viewerRole: role });
  } catch (error) {
    console.error("getDoubt error:", error);
    res.status(500).json({ success: false, message: "Could not load the doubt." });
  }
};

// Reply in the chat (student, assigned mentor or faculty)
export const addMessage = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ success: false, message: "Write a message first." });

    const doubt = await Doubt.findById(req.params.id);
    if (!doubt) return res.status(404).json({ success: false, message: "Doubt not found." });
    const role = await roleIn(doubt, req.user);
    if (!role) return res.status(403).json({ success: false, message: "Not allowed." });

    doubt.messages.push({ sender: req.user._id, senderRole: role, text: text.trim() });
    doubt.lastMessageAt = new Date();
    if (doubt.status === "resolved" && role === "student") doubt.status = "open"; // follow-up reopens it
    await doubt.save();

    // notifications: everyone involved except the sender
    const admins = await staffFor(doubt.subject);
    const label = role === "faculty" ? "Faculty" : role === "mentor" ? `Mentor ${req.user.name}` : req.user.name;
    let targets = [];
    if (role === "student") targets = [...admins, doubt.mentor];
    else if (role === "faculty") targets = [doubt.student, doubt.mentor];
    else targets = [doubt.student, ...admins];
    targets = targets.filter((t) => t && !same(t, req.user._id));
    await notifyMany(targets, `${label} replied on the doubt: "${doubt.title}"`);
    if (role === "student") await alertAdmins({ type: "doubt", message: `${req.user.name} replied on the doubt: "${doubt.title}"`, link: "/admin/doubts" });
    res.json({ success: true });
  } catch (error) {
    console.error("addMessage error:", error);
    res.status(500).json({ success: false, message: "Could not send the message." });
  }
};

// Mark resolved / reopen
export const setStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["open", "resolved"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status." });
    }
    const doubt = await Doubt.findById(req.params.id);
    if (!doubt) return res.status(404).json({ success: false, message: "Doubt not found." });
    const role = await roleIn(doubt, req.user);
    if (role !== "faculty" && role !== "student") {
      return res.status(403).json({ success: false, message: "Not allowed." });
    }
    doubt.status = status;
    await doubt.save();
    res.json({ success: true });
  } catch (error) {
    console.error("setStatus error:", error);
    res.status(500).json({ success: false, message: "Could not update the doubt." });
  }
};

// Faculty: strong students who are enrolled in this doubt's course (best readiness first)
export const mentorSuggestions = async (req, res) => {
  try {
    const doubt = await Doubt.findById(req.params.id).lean();
    if (!doubt) return res.status(404).json({ success: false, message: "Doubt not found." });
    if ((await roleIn(doubt, req.user)) !== "faculty") return res.status(403).json({ success: false, message: "Not allowed." });
    const { students } = await evaluateAll();
    const pool = students
      .filter((s) => s.segment === "Strong" && !same(s._id, doubt.student) && s.courses.some((c) => c.slug === doubt.subject))
      .sort((a, b) => (b.readiness || 0) - (a.readiness || 0))
      .slice(0, 6)
      .map((s) => ({ _id: s._id, name: s.name, readiness: s.readiness, segment: s.segment }));
    res.json({ success: true, suggestions: pool });
  } catch (error) {
    console.error("mentorSuggestions error:", error);
    res.status(500).json({ success: false, message: "Could not load mentor suggestions." });
  }
};

// Faculty: choose (or remove) a peer mentor for a doubt
export const assignMentor = async (req, res) => {
  try {
    if (!req.user.isAdmin) return res.status(403).json({ success: false, message: "Faculty only." });
    const { mentorId } = req.body;
    const doubt = await Doubt.findById(req.params.id);
    if (!doubt) return res.status(404).json({ success: false, message: "Doubt not found." });
    if ((await roleIn(doubt, req.user)) !== "faculty") return res.status(403).json({ success: false, message: "This doubt is not in your courses." });

    if (!mentorId) {
      doubt.mentor = null;
      await doubt.save();
      return res.json({ success: true });
    }
    if (same(mentorId, doubt.student)) {
      return res.status(400).json({ success: false, message: "A student cannot mentor their own doubt." });
    }
    const mentor = await User.findById(mentorId).select("name isAdmin");
    if (!mentor || mentor.isAdmin) return res.status(400).json({ success: false, message: "Pick a student as mentor." });

    doubt.mentor = mentor._id;
    await doubt.save();
    await notifyMany([mentor._id], `You were chosen as a peer mentor for the doubt: "${doubt.title}". Open Doubts to help.`);
    await notifyMany([doubt.student], `${mentor.name} (a top student) will help you with: "${doubt.title}"`);
    res.json({ success: true });
  } catch (error) {
    console.error("assignMentor error:", error);
    res.status(500).json({ success: false, message: "Could not assign the mentor." });
  }
};
