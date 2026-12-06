// Rankings. Points are worked out from what students actually did, so they can never drift:
//   DSA board        10 points for every DSA problem solved in the code editor
//   Challenge board  the challenge's points (default 20) for every coding challenge solved in the editor
//   Games board      the best score in each game, added together (replaying a game only counts if you beat your best)
//   Course board     5 per lesson completed + up to 10 per quiz (best score) + up to 20 per mock test (best score)
import mongoose from "mongoose";
import User from "../models/User.js";
import { STUDENT_QUERY } from "../utils/roles.js";
import Content from "../models/Content.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import DSAProgress from "../models/DSAProgress.js";
import ChallengeProgress from "../models/ChallengeProgress.js";
import UserProgress from "../models/UserProgress.js";
import QuizAttempt from "../models/QuizAttempt.js";
import MockTestAttempt from "../models/MockTestAttempt.js";
import GameAttempt from "../models/GameAttempt.js";

const oid = (x) => new mongoose.Types.ObjectId(String(x));

// -> Map(userId -> { points, count })
const dsaScores = async () => {
  const ids = await Content.find({ type: "dsaProblem", "testCases.0": { $exists: true } }).distinct("_id");
  const rows = await DSAProgress.aggregate([{ $match: { status: "solved", content: { $in: ids } } }, { $group: { _id: "$user", n: { $sum: 1 } } }]);
  return new Map(rows.map((r) => [String(r._id), { points: r.n * 10, count: r.n }]));
};

const challengeScores = async () => {
  const probs = await Content.find({ type: "codingChallenge", "testCases.0": { $exists: true } }).select("points").lean();
  const worth = new Map(probs.map((p) => [String(p._id), p.points || 20]));
  const rows = await ChallengeProgress.find({ status: "solved", content: { $in: probs.map((p) => p._id) } }).select("user content").lean();
  const m = new Map();
  rows.forEach((r) => {
    const k = String(r.user), cur = m.get(k) || { points: 0, count: 0 };
    cur.points += worth.get(String(r.content)) || 20; cur.count += 1; m.set(k, cur);
  });
  return m;
};

// best score per game for every student, added together
const gameScores = async () => {
  const rows = await GameAttempt.aggregate([
    { $group: { _id: { u: "$user", g: "$game" }, best: { $max: "$score" } } },
    { $group: { _id: "$_id.u", pts: { $sum: "$best" }, n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), { points: Math.round(r.pts), count: r.n }]));
};

const courseScores = async (slug, userIds) => {
  const contents = await Content.find({ subject: slug }).select("type").lean();
  const ids = (types) => contents.filter((c) => types.includes(c.type)).map((c) => c._id);
  const lessonIds = ids(["note", "pdf", "video", "resource"]), quizIds = ids(["quiz", "mcq"]), mockIds = ids(["mockTest"]);
  const users = userIds.map(oid);
  const m = new Map();
  const add = (u, key, pts, n = 0) => { const k = String(u); const cur = m.get(k) || { points: 0, count: 0 }; cur.points += pts; cur.count += n; m.set(k, cur); };

  const les = await UserProgress.aggregate([{ $match: { user: { $in: users }, content: { $in: lessonIds }, completed: true } }, { $group: { _id: "$user", n: { $sum: 1 } } }]);
  les.forEach((r) => add(r._id, "l", r.n * 5, r.n));
  const qz = await QuizAttempt.aggregate([
    { $match: { user: { $in: users }, content: { $in: quizIds } } },
    { $group: { _id: { u: "$user", c: "$content" }, best: { $max: "$scorePercent" } } },
    { $group: { _id: "$_id.u", pts: { $sum: { $divide: ["$best", 10] } } } },
  ]);
  qz.forEach((r) => add(r._id, "q", r.pts));
  const mk = await MockTestAttempt.aggregate([
    { $match: { user: { $in: users }, content: { $in: mockIds } } },
    { $group: { _id: { u: "$user", c: "$content" }, best: { $max: { $cond: [{ $gt: ["$totalMarks", 0] }, { $divide: ["$scoredMarks", "$totalMarks"] }, 0] } } } },
    { $group: { _id: "$_id.u", pts: { $sum: { $multiply: ["$best", 20] } } } },
  ]);
  mk.forEach((r) => add(r._id, "m", r.pts));
  m.forEach((v) => (v.points = Math.round(v.points)));
  return m;
};

// turn a score map into a ranked list (everybody in `pool` is ranked, zero scores share the last place)
const rankList = (scores, pool) => {
  const rows = pool.map((u) => ({ id: String(u._id), name: u.name, college: u.college || "", points: scores.get(String(u._id))?.points || 0, count: scores.get(String(u._id))?.count || 0 }));
  rows.sort((a, b) => b.points - a.points || b.count - a.count || a.name.localeCompare(b.name));
  let last = null, rank = 0;
  rows.forEach((r, i) => { if (r.points !== last) { rank = i + 1; last = r.points; } r.rank = rank; });
  return rows;
};

const students = () => User.find({ ...STUDENT_QUERY }).select("name college").lean();

// view for the screen: every student on the board (up to 200), zero scores included
const view = (board, rows, meId, extra = {}) => ({
  success: true, board, total: rows.length, ...extra,
  top: rows.slice(0, 200).map((r) => ({ rank: r.rank, name: r.name, college: r.college, points: r.points, count: r.count, isMe: r.id === String(meId) })),
  me: (() => { const r = rows.find((x) => x.id === String(meId)); return r ? { rank: r.rank, points: r.points, count: r.count } : null; })(),
});

// GET /api/leaderboard/dsa   |  /challenges   |  /course/:slug
export const getBoard = async (req, res) => {
  try {
    const { board, slug } = req.params;
    if (board === "dsa") return res.json(view("dsa", rankList(await dsaScores(), await students()), req.user._id));
    if (board === "games") return res.json(view("games", rankList(await gameScores(), await students()), req.user._id));
    if (board === "challenges") return res.json(view("challenges", rankList(await challengeScores(), await students()), req.user._id));
    if (board === "course") {
      const course = await Course.findOne({ slug });
      if (!course) return res.status(404).json({ success: false, message: "Course not found." });
      const enr = await Enrollment.find({ course: course._id }).select("user").lean();
      const pool = await User.find({ _id: { $in: enr.map((e) => e.user) }, ...STUDENT_QUERY }).select("name college").lean();
      const scores = await courseScores(course.slug, pool.map((u) => u._id));
      return res.json(view("course", rankList(scores, pool), req.user._id, { course: { title: course.title, slug: course.slug } }));
    }
    res.status(400).json({ success: false, message: "Unknown board." });
  } catch (e) { console.error("getBoard:", e.message); res.status(500).json({ success: false, message: "Could not load the ranking." }); }
};

// GET /api/leaderboard/summary — my points and rank on every board (used on the profile page)
export const getMySummary = async (req, res) => {
  try {
    const me = String(req.user._id);
    const pool = await students();
    const pick = (scores) => { const rows = rankList(scores, pool); const r = rows.find((x) => x.id === me); return { rank: r?.rank || null, points: r?.points || 0, of: rows.length }; };
    const dsa = pick(await dsaScores());
    const challenges = pick(await challengeScores());
    const games = pick(await gameScores());
    const enr = await Enrollment.find({ user: req.user._id }).populate("course", "title slug isPublished").lean();
    const courses = [];
    for (const e of enr) {
      const c = e.course; if (!c || !c.isPublished) continue;
      const others = await Enrollment.find({ course: c._id }).select("user").lean();
      const cp = await User.find({ _id: { $in: others.map((o) => o.user) }, ...STUDENT_QUERY }).select("name college").lean();
      const rows = rankList(await courseScores(c.slug, cp.map((u) => u._id)), cp);
      const r = rows.find((x) => x.id === me);
      courses.push({ title: c.title, slug: c.slug, rank: r?.rank || null, points: r?.points || 0, of: rows.length });
    }
    const totalPoints = dsa.points + challenges.points + games.points + courses.reduce((a, c) => a + c.points, 0);
    res.json({ success: true, totalPoints, dsa, challenges, games, courses });
  } catch (e) { console.error("getMySummary:", e.message); res.status(500).json({ success: false, message: "Could not load your ranks." }); }
};
