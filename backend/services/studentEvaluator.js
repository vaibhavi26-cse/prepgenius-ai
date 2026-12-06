// Evaluates every student on all signals and groups them with the ML service.
import Notification from "../models/Notification.js";
import { staffFor } from "../utils/scope.js";
import User from "../models/User.js";
import Content from "../models/Content.js";
import Enrollment from "../models/Enrollment.js";
import QuizAttempt from "../models/QuizAttempt.js";
import MockTestAttempt from "../models/MockTestAttempt.js";
import UserProgress from "../models/UserProgress.js";
import GameAttempt from "../models/GameAttempt.js";
import Doubt from "../models/Doubt.js";
import { analyzeAttempts } from "./gameAnalytics.js";

const ML_URL = process.env.ML_URL || "http://127.0.0.1:8000";
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const DAY = 86400000;

// ---- the 7 features + topic accuracy for ONE student ----
export const computeStudentData = async (userId) => {
  const enrollments = await Enrollment.find({ user: userId }).populate("course", "slug title");
  const courses = enrollments.filter((e) => e.course).map((e) => ({ slug: e.course.slug, title: e.course.title }));
  if (!courses.length) return { enrolled: false, courses: [], features: null, topics: [], lastActive: null };

  const contents = await Content.find({
    subject: { $in: courses.map((c) => c.slug) },
    type: { $in: ["note", "quiz", "mcq", "mockTest", "video"] },
  }).select("subject module type");
  const info = {};
  contents.forEach((c) => (info[String(c._id)] = c));
  const ids = contents.map((c) => c._id);

  const [quizAttempts, mockAttempts, progress] = await Promise.all([
    QuizAttempt.find({ user: userId, content: { $in: ids } }),
    MockTestAttempt.find({ user: userId, content: { $in: ids } }),
    UserProgress.find({ user: userId, content: { $in: ids } }),
  ]);

  const doneQuiz = new Set(quizAttempts.map((a) => String(a.content)));
  const doneMock = new Set(mockAttempts.map((a) => String(a.content)));
  const progress_pct = contents.length
    ? clamp(((progress.length + doneQuiz.size + doneMock.size) / contents.length) * 100, 0, 100)
    : 0;
  const quiz_accuracy = quizAttempts.length ? mean(quizAttempts.map((a) => a.scorePercent || 0)) : 0;
  const mockScores = mockAttempts.map((a) =>
    a.totalMarks > 0 ? clamp((a.scoredMarks / a.totalMarks) * 100, 0, 100) : 0
  );
  const mock_score = mean(mockScores);

  const days = new Set();
  let lastActive = null;
  const touch = (d) => {
    const t = new Date(d);
    days.add(t.toDateString());
    if (!lastActive || t > lastActive) lastActive = t;
  };
  [...quizAttempts, ...mockAttempts].forEach((a) => touch(a.createdAt));
  progress.forEach((p) => touch(p.updatedAt || p.createdAt));
  let streak_days = 0;
  const cursor = new Date();
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  while (days.has(cursor.toDateString()) && streak_days < 30) {
    streak_days++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const notes = contents.filter((c) => c.type === "note");
  const notesDone = progress.filter((p) => info[String(p.content)]?.type === "note").length;
  const notes_read_pct = notes.length ? clamp((notesDone / notes.length) * 100, 0, 100) : 0;

  const byTopic = {};
  const addAcc = (contentId, acc) => {
    const c = info[String(contentId)];
    if (!c) return;
    const k = `${c.subject}||${c.module || "General"}`;
    (byTopic[k] = byTopic[k] || []).push(acc);
  };
  quizAttempts.forEach((a) => addAcc(a.content, a.scorePercent || 0));
  mockAttempts.forEach((a, i) => addAcc(a.content, mockScores[i]));
  const topics = Object.entries(byTopic).map(([k, v]) => {
    const [subject, module] = k.split("||");
    return { subject, module, accuracy: Math.round(mean(v)), attempts: v.length };
  });
  const weak_topic_ratio = topics.length ? topics.filter((t) => t.accuracy < 50).length / topics.length : 0.5;

  return {
    enrolled: true,
    courses,
    lastActive,
    topics,
    counts: { quizzes: quizAttempts.length, mocks: mockAttempts.length },
    features: {
      progress_pct: +progress_pct.toFixed(1),
      quiz_accuracy: +quiz_accuracy.toFixed(1),
      mocks_taken: Math.min(mockAttempts.length, 15),
      mock_score: +mock_score.toFixed(1),
      streak_days,
      notes_read_pct: +notes_read_pct.toFixed(1),
      weak_topic_ratio: +weak_topic_ratio.toFixed(3),
    },
  };
};

// plain rule-based fallback used only when the ML service is offline
const fallbackSegment = (f) => {
  const score = mean([f.progress_pct, f.quiz_accuracy, f.mock_score, f.notes_read_pct]);
  return { readiness: Math.round(score), segment: score >= 65 ? "Strong" : score >= 35 ? "Average" : "Needs help", confidence: 0 };
};

const riskFlags = (d, daysInactive, game, openDoubts) => {
  const flags = [];
  if (!d.enrolled) return ["Has not enrolled in any course"];
  if (daysInactive === null) flags.push("No study activity yet");
  else if (daysInactive >= 7) flags.push(`Inactive for ${daysInactive} days`);
  if (d.counts.quizzes >= 2 && d.features.quiz_accuracy < 40) flags.push("Low quiz accuracy");
  if (d.counts.mocks === 0 && d.features.progress_pct > 20) flags.push("No mock tests attempted");
  if (d.features.weak_topic_ratio > 0.6 && d.topics.length >= 2) flags.push("Most topics are weak");
  if (d.features.streak_days === 0 && daysInactive !== null && daysInactive >= 3) flags.push("Streak broken");
  if (game.overall !== null && game.overall < 40) flags.push("Low game skill scores");
  if (openDoubts > 0) flags.push(`${openDoubts} open doubt${openDoubts > 1 ? "s" : ""}`);
  return flags;
};

let cache = { at: 0, data: null };

// when the ML model puts a student in "Needs help", tell the faculty of that student's courses (max once a day per student; checked in the DB so it also works on serverless)
const notifyAtRisk = async (students) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  for (const s of students) {
    if (s.segment !== "Needs help" || !s.enrolled) continue;
    const link = `/admin/students/${s._id}`;
    if (await Notification.exists({ type: "at_risk", link, createdAt: { $gte: since } })) continue;
    const staff = new Set();
    for (const c of s.courses) (await staffFor(c.slug)).forEach((f) => staff.add(String(f)));
    const rows = [...staff].map((u) => ({ user: u, type: "at_risk", message: `ML flagged ${s.name} as "Needs help" (readiness ${s.readiness ?? "n/a"}/100)`, link }));
    if (rows.length) await Notification.insertMany(rows);
  }
};

// ---- evaluate everyone (cached for 20 s) ----
export const evaluateAll = async ({ fresh = false } = {}) => {
  if (!fresh && cache.data && Date.now() - cache.at < 20000) return cache.data;

  const users = await User.find({ isAdmin: { $ne: true } }).select("name email college branch createdAt").lean();
  const ids = users.map((u) => u._id);
  const [datas, gameDocs, doubtAgg] = await Promise.all([
    Promise.all(users.map((u) => computeStudentData(u._id))),
    GameAttempt.find({ user: { $in: ids } }).sort({ createdAt: 1 }).lean(),
    Doubt.aggregate([
      { $match: { status: "open", student: { $in: ids } } },
      { $group: { _id: "$student", n: { $sum: 1 } } },
    ]),
  ]);
  const gamesBy = {};
  gameDocs.forEach((g) => (gamesBy[String(g.user)] = gamesBy[String(g.user)] || []).push(g));
  const doubtsBy = {};
  doubtAgg.forEach((d) => (doubtsBy[String(d._id)] = d.n));

  // one batch call to the ML service for everybody who is enrolled
  const enrolledIdx = datas.map((d, i) => (d.enrolled ? i : -1)).filter((i) => i >= 0);
  let mlAvailable = true;
  const mlBy = {};
  if (enrolledIdx.length) {
    try {
      const r = await fetch(`${ML_URL}/predict/segment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: enrolledIdx.map((i) => ({ id: String(users[i]._id), ...datas[i].features })) }),
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) throw new Error(`ML replied ${r.status}`);
      (await r.json()).results.forEach((x) => (mlBy[x.id] = x));
    } catch (err) {
      console.error("Segmentation ML unavailable:", err.message);
      mlAvailable = false;
    }
  }

  const students = users.map((u, i) => {
    const d = datas[i];
    const id = String(u._id);
    const game = analyzeAttempts(gamesBy[id] || []);
    const daysInactive = d.lastActive ? Math.floor((Date.now() - new Date(d.lastActive)) / DAY) : null;
    const openDoubts = doubtsBy[id] || 0;

    let readiness = null, segment = "Not started", confidence = 0;
    if (d.enrolled) {
      const m = mlBy[id] || fallbackSegment(d.features);
      readiness = m.readiness;
      segment = m.segment;
      confidence = m.confidence;
    }
    // overall evaluation = ML readiness, blended with game skill when the student plays
    const evaluation =
      readiness === null ? null : Math.round(game.overall !== null ? readiness * 0.85 + game.overall * 0.15 : readiness);

    return {
      _id: id,
      name: u.name,
      email: u.email,
      college: u.college,
      branch: u.branch,
      enrolled: d.enrolled,
      courses: d.courses,
      features: d.features,
      topics: d.topics,
      counts: d.counts || { quizzes: 0, mocks: 0 },
      readiness,
      segment,
      confidence,
      evaluation,
      game: { overall: game.overall, plays: game.totalPlays, skills: game.skills },
      gameFull: game,
      lastActive: d.lastActive,
      daysInactive,
      openDoubts,
      flags: riskFlags(d, daysInactive, game, openDoubts),
    };
  });

  notifyAtRisk(students).catch(() => {});
  cache = { at: Date.now(), data: { students, mlAvailable } };
  return cache.data;
};

// suggest strong classmates who share a course (peer mentoring)
export const suggestMentors = (student, all) => {
  const mine = new Set(student.courses.map((c) => c.slug));
  return all
    .filter((s) => s._id !== student._id && s.segment === "Strong" && s.courses.some((c) => mine.has(c.slug)))
    .sort((a, b) => (b.readiness || 0) - (a.readiness || 0))
    .slice(0, 3)
    .map((s) => ({
      _id: s._id,
      name: s.name,
      readiness: s.readiness,
      sharedCourses: s.courses.filter((c) => mine.has(c.slug)).map((c) => c.title),
    }));
};
