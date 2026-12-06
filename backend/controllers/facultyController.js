import Doubt from "../models/Doubt.js";
import Notification from "../models/Notification.js";
import { evaluateAll, suggestMentors } from "../services/studentEvaluator.js";
import { teachingSlugs } from "../utils/scope.js";
import { computeDemographics } from "../services/demographics.js";

// evaluated students, limited to those enrolled in the courses this faculty teaches (admin sees all)
const scopedStudents = async (req, opts) => {
  const teach = await teachingSlugs(req.user);
  const data = await evaluateAll(opts);
  const students = teach === null ? data.students : data.students.filter((s) => s.courses.some((c) => teach.includes(c.slug)));
  return { ...data, students, teach };
};

const slim = (s) => ({
  _id: s._id,
  name: s.name,
  email: s.email,
  college: s.college,
  enrolled: !!s.enrolled,
  courses: s.courses.map((c) => c.title),
  readiness: s.readiness,
  evaluation: s.evaluation,
  segment: s.segment,
  confidence: s.confidence,
  game: { overall: s.game.overall, plays: s.game.plays },
  quizAccuracy: s.features?.quiz_accuracy ?? null,
  mockScore: s.features?.mock_score ?? null,
  streak: s.features?.streak_days ?? 0,
  progress: s.features?.progress_pct ?? 0,
  daysInactive: s.daysInactive,
  openDoubts: s.openDoubts,
  flags: s.flags,
});

// GET /api/faculty/overview
export const getOverview = async (req, res) => {
  try {
    const { students, mlAvailable, teach } = await scopedStudents(req, { fresh: true });
    const active = students.filter((s) => s.enrolled);
    const count = (seg) => active.filter((s) => s.segment === seg).length;
    const scored = active.filter((s) => s.readiness !== null);
    const atRisk = active.filter((s) => s.segment === "Needs help" || (s.daysInactive !== null && s.daysInactive >= 7));

    const openDoubts = await Doubt.find({ status: "open", ...(teach === null ? {} : { subject: { $in: teach } }) }).select("messages.senderRole").lean();
    const open = openDoubts.length;
    // "waiting" = the student wrote last, so faculty owes a reply
    const waiting = openDoubts.filter((d) => d.messages[d.messages.length - 1]?.senderRole === "student").length;

    res.json({
      success: true,
      mlAvailable,
      totals: {
        students: students.length,
        enrolled: active.length,
        avgReadiness: scored.length ? Math.round(scored.reduce((s, x) => s + x.readiness, 0) / scored.length) : 0,
        atRisk: atRisk.length,
        openDoubts: open,
        waitingDoubts: waiting,
      },
      segments: {
        Strong: count("Strong"),
        Average: count("Average"),
        "Needs help": count("Needs help"),
        "Not started": students.length - active.length,
      },
      top: [...scored].sort((a, b) => b.evaluation - a.evaluation).slice(0, 5).map(slim),
      needHelp: [...atRisk].sort((a, b) => (a.readiness ?? 0) - (b.readiness ?? 0)).slice(0, 5).map(slim),
    });
  } catch (error) {
    console.error("getOverview error:", error);
    res.status(500).json({ success: false, message: "Could not build the overview." });
  }
};

// GET /api/faculty/students
export const listStudents = async (req, res) => {
  try {
    const { students, mlAvailable } = await scopedStudents(req);
    res.json({ success: true, mlAvailable, students: students.map(slim) });
  } catch (error) {
    console.error("listStudents error:", error);
    res.status(500).json({ success: false, message: "Could not load students." });
  }
};

// GET /api/faculty/students/:id
export const getStudent = async (req, res) => {
  try {
    const { students, mlAvailable } = await scopedStudents(req);
    const s = students.find((x) => x._id === req.params.id);
    if (!s) return res.status(404).json({ success: false, message: "Student not found." });

    const doubts = await Doubt.find({ student: s._id }).sort({ lastMessageAt: -1 }).limit(5).select("title subject status lastMessageAt").lean();
    const weakTopics = s.topics.filter((t) => t.accuracy < 50).sort((a, b) => a.accuracy - b.accuracy);
    const strongTopics = s.topics.filter((t) => t.accuracy >= 75).sort((a, b) => b.accuracy - a.accuracy);

    res.json({
      success: true,
      mlAvailable,
      student: {
        ...slim(s),
        branch: s.branch,
        features: s.features,
        counts: s.counts,
        lastActive: s.lastActive,
        weakTopics,
        strongTopics,
        gameInsights: s.gameFull,
        mentors: s.segment === "Needs help" || s.segment === "Average" ? suggestMentors(s, students) : [],
        doubts,
      },
    });
  } catch (error) {
    console.error("getStudent error:", error);
    res.status(500).json({ success: false, message: "Could not load the student." });
  }
};

// POST /api/faculty/students/:id/nudge  { message }
export const nudgeStudent = async (req, res) => {
  try {
    const message = (req.body.message || "").trim();
    if (!message) return res.status(400).json({ success: false, message: "Write a message first." });
    const { students } = await scopedStudents(req);
    if (!students.some((x) => x._id === req.params.id)) {
      return res.status(403).json({ success: false, message: "This student is not in your courses." });
    }
    await Notification.create({
      user: req.params.id,
      type: "general",
      message: `Message from faculty: ${message}`.slice(0, 300),
      link: "/dashboard",
    });
    res.json({ success: true });
  } catch (error) {
    console.error("nudgeStudent error:", error);
    res.status(500).json({ success: false, message: "Could not send the message." });
  }
};

// GET /api/faculty/ml-info  - model status + class-wide weak topics
export const getMlInfo = async (req, res) => {
  const ML_URL = process.env.ML_URL || "http://127.0.0.1:8000";
  let models = null;
  try {
    const r = await fetch(`${ML_URL}/model-info`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error(`ML replied ${r.status}`);
    models = await r.json();
  } catch (err) {
    console.error("ML info unavailable:", err.message);
  }

  // average accuracy per course/module across all students
  const { students } = await evaluateAll();
  const agg = {};
  students.forEach((st) =>
    st.topics.forEach((t) => {
      const k = `${t.subject}||${t.module}`;
      agg[k] = agg[k] || { subject: t.subject, module: t.module, sum: 0, n: 0, students: 0 };
      agg[k].sum += t.accuracy;
      agg[k].n += 1;
      agg[k].students += 1;
    })
  );
  const classTopics = Object.values(agg)
    .map((a) => ({ subject: a.subject, module: a.module, accuracy: Math.round(a.sum / a.n), students: a.students }))
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 8);

  res.json({ success: true, online: !!models, models, classTopics });
};


// GET /api/faculty/demographics — anonymous class statistics (counts only, never individual phone / photo / date of birth)
export const getDemographics = async (req, res) => {
  try {
    const { students } = await scopedStudents(req, {});
    res.json({ success: true, ...(await computeDemographics(students)) });
  } catch (e) { console.error("getDemographics:", e.message); res.status(500).json({ success: false, message: "Could not load the statistics." }); }
};
