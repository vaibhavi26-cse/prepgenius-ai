// Creates DEMO faculty and student accounts with realistic study activity, so the faculty/admin
// dashboards and the ML insights (needs-help / average / strong, weak topics, readiness) have data to work on.
// These accounts are marked isDemo and use ...pgdemo@gmail.com e-mails. They are NOT real people.
//   node scripts/seedDemoAccounts.js            -> create them
//   node scripts/seedDemoAccounts.js --remove   -> delete every demo account and all their activity
// Login password for every demo account: Demo@1234
import dotenv from "dotenv";
dotenv.config();
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Course from "../models/Course.js";
import Content from "../models/Content.js";
import Enrollment from "../models/Enrollment.js";
import UserProgress from "../models/UserProgress.js";
import QuizAttempt from "../models/QuizAttempt.js";
import MockTestAttempt from "../models/MockTestAttempt.js";
import ActivityLog from "../models/ActivityLog.js";
import CodeSubmission from "../models/CodeSubmission.js";
import ChallengeProgress from "../models/ChallengeProgress.js";
import DSAProgress from "../models/DSAProgress.js";
import GameAttempt from "../models/GameAttempt.js";
import Doubt from "../models/Doubt.js";
import Notification from "../models/Notification.js";
import { encrypt } from "../utils/crypto.js";

const PASSWORD = "Demo@1234";
const DAY = 86400000;

// small repeatable random generator, so every run gives the same kind of data
let seed = 20261207;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const gauss = (sd) => (rnd() + rnd() + rnd() - 1.5) * (sd / 0.5);
const ymd = (d) => d.toISOString().slice(0, 10);

const FACULTY = [
  { name: "Dr. Meera Kulkarni", email: "meera.kulkarni.pgdemo@gmail.com", department: "Computer Science", courses: ["dsa", "oops", "dbms"] },
  { name: "Prof. Rahul Verma", email: "rahul.verma.pgdemo@gmail.com", department: "Computer Science", courses: ["os", "cn"] },
  { name: "Ms. Kavya Nair", email: "kavya.nair.pgdemo@gmail.com", department: "Training and Placement", courses: ["aptitude", "interview", "webdev"] },
];

// skill = how strong the student really is (0-1), eng = how often they study (0-1), last = days since last activity, streak = recent daily streak
const STUDENTS = [
  { name: "Aarav Sharma", gender: "Male", branch: "CSE", sem: 7, college: "SPSU Udaipur", city: "Udaipur", yob: 2003, skill: 0.88, eng: 0.95, last: 0, streak: 12, courses: ["dsa", "oops", "dbms", "aptitude"], dsa: 12 },
  { name: "Ananya Iyer", gender: "Female", branch: "CSE", sem: 7, college: "SPSU Udaipur", city: "Udaipur", yob: 2003, skill: 0.82, eng: 0.9, last: 0, streak: 9, courses: ["dsa", "os", "cn", "interview"], dsa: 10 },
  { name: "Ishita Gupta", gender: "Female", branch: "IT", sem: 7, college: "JECRC Jaipur", city: "Jaipur", yob: 2003, skill: 0.78, eng: 0.85, last: 1, streak: 6, courses: ["webdev", "dbms", "dsa"], dsa: 8 },
  { name: "Rohan Mehta", gender: "Male", branch: "CSE", sem: 5, college: "SPSU Udaipur", city: "Chittorgarh", yob: 2004, skill: 0.62, eng: 0.75, last: 1, streak: 4, courses: ["dsa", "oops", "os"], dsa: 6 },
  { name: "Priya Singh", gender: "Female", branch: "CSE", sem: 5, college: "SPSU Udaipur", city: "Udaipur", yob: 2004, skill: 0.58, eng: 0.7, last: 2, streak: 3, courses: ["aptitude", "interview", "dbms", "cn"], dsa: 5 },
  { name: "Karan Patel", gender: "Male", branch: "ECE", sem: 5, college: "Govt. Engineering College Ajmer", city: "Ajmer", yob: 2004, skill: 0.55, eng: 0.6, last: 3, streak: 2, courses: ["webdev", "oops", "aptitude"], dsa: 4 },
  { name: "Sneha Joshi", gender: "Female", branch: "IT", sem: 5, college: "JECRC Jaipur", city: "Jaipur", yob: 2004, skill: 0.6, eng: 0.65, last: 2, streak: 3, courses: ["dsa", "dbms", "interview"], dsa: 5 },
  { name: "Vikram Rathore", gender: "Male", branch: "CSE", sem: 3, college: "SPSU Udaipur", city: "Bhilwara", yob: 2005, skill: 0.42, eng: 0.45, last: 6, streak: 1, courses: ["dsa", "oops", "cn"], dsa: 2 },
  { name: "Pooja Yadav", gender: "Female", branch: "CSE", sem: 3, college: "SPSU Udaipur", city: "Udaipur", yob: 2005, skill: 0.35, eng: 0.4, last: 8, streak: 0, courses: ["os", "dbms", "aptitude"], dsa: 1 },
  { name: "Mohit Jain", gender: "Male", branch: "ECE", sem: 3, college: "Govt. Engineering College Ajmer", city: "Ajmer", yob: 2005, skill: 0.3, eng: 0.35, last: 11, streak: 0, courses: ["webdev", "interview", "cn"], dsa: 1 },
  { name: "Nisha Choudhary", gender: "Female", branch: "IT", sem: 3, college: "JECRC Jaipur", city: "Jaipur", yob: 2005, skill: 0.4, eng: 0.1, last: 21, streak: 0, courses: ["aptitude", "oops"], dsa: 0 },
  { name: "Aditya Soni", gender: "Male", branch: "CSE", sem: 5, college: "SPSU Udaipur", city: "Udaipur", yob: 2004, skill: 0.5, eng: 0.08, last: 26, streak: 0, courses: ["dsa", "os"], dsa: 0 },
];

const DOUBTS = {
  dsa: ["Why is merge sort O(n log n) even in the worst case?", "Difference between BFS and DFS for finding shortest path?"],
  oops: ["When should I use an abstract class instead of an interface?"],
  dbms: ["How do I decide between 3NF and BCNF?", "What does a correlated subquery do exactly?"],
  os: ["How does the banker's algorithm check a safe state?"],
  cn: ["Why does TCP need a three-way handshake?"],
  webdev: ["What is the difference between props and state in React?"],
  aptitude: ["Shortcut for successive percentage change questions?"],
};

const removeAll = async () => {
  const demo = await User.find({ isDemo: true }).select("_id").lean();
  const ids = demo.map((u) => u._id);
  if (!ids.length) return console.log("No demo accounts found.");
  const del = async (M, f) => (await M.deleteMany(f)).deletedCount;
  const n = {
    quizAttempts: await del(QuizAttempt, { user: { $in: ids } }),
    mockAttempts: await del(MockTestAttempt, { user: { $in: ids } }),
    progress: await del(UserProgress, { user: { $in: ids } }),
    activity: await del(ActivityLog, { user: { $in: ids } }),
    code: await del(CodeSubmission, { user: { $in: ids } }),
    dsaSolved: await del(DSAProgress, { user: { $in: ids } }),
    games: await del(GameAttempt, { user: { $in: ids } }),
    challenges: await del(ChallengeProgress, { user: { $in: ids } }),
    enrollments: await del(Enrollment, { user: { $in: ids } }),
    doubts: await del(Doubt, { student: { $in: ids } }),
    notifications: await del(Notification, { user: { $in: ids } }),
  };
  await Course.updateMany({}, { $pull: { faculty: { $in: ids } } });
  const users = await del(User, { _id: { $in: ids } });
  console.log(`Removed ${users} demo accounts and:`, n);
};

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  if (process.argv.includes("--remove")) { await removeAll(); return; }
  if (await User.exists({ isDemo: true })) { console.log("Demo accounts already exist. Run with --remove first to recreate them."); return; }

  const hash = await bcrypt.hash(PASSWORD, 10);
  const courses = Object.fromEntries((await Course.find({}).lean()).map((c) => [c.slug, c]));
  const missing = [...new Set([...FACULTY.flatMap((f) => f.courses), ...STUDENTS.flatMap((s) => s.courses)])].filter((s) => !courses[s]);
  if (missing.length) throw new Error(`These courses do not exist: ${missing.join(", ")}`);

  // ---------- faculty ----------
  const facByCourse = {};
  for (const f of FACULTY) {
    const u = await User.create({ name: f.name, email: f.email, password: hash, role: "faculty", isAdmin: true, approved: true, active: true, department: f.department, college: "SPSU Udaipur", isDemo: true });
    for (const slug of f.courses) {
      await Course.updateOne({ _id: courses[slug]._id }, { $addToSet: { faculty: u._id } });
      facByCourse[slug] = u._id;
    }
  }

  const contentBy = {};
  for (const slug of Object.keys(courses)) contentBy[slug] = await Content.find({ subject: slug, type: { $in: ["note", "quiz", "mcq", "mockTest", "video"] } }).lean();
  const dsaProblems = await Content.find({ type: "dsaProblem", "testCases.0": { $exists: true } }).select("module").lean();
  const challenges = await Content.find({ type: "codingChallenge" }).select("_id").lean();

  const counts = { students: 0, quiz: 0, mock: 0, notes: 0, code: 0, doubts: 0 };
  const dsaStudents = [];

  // ---------- students ----------
  for (const s of STUDENTS) {
    const email = `${s.name.toLowerCase().replace(/[^a-z]+/g, ".")}.pgdemo@gmail.com`;
    const dob = new Date(Date.UTC(s.yob, Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 27)));
    const user = await User.create({
      name: s.name, email, password: hash, role: "student", isAdmin: false, approved: true, active: true,
      college: s.college, branch: s.branch, semester: s.sem, location: s.city, isDemo: true,
      gender: s.gender, dobEnc: encrypt(ymd(dob)), bio: "Demo account for testing.",
    });
    counts.students++;

    const activeDays = new Map(); // YYYY-MM-DD -> number of actions
    const when = () => {
      // 55% of the time inside the current streak, otherwise anywhere in the last month before the last active day
      const back = s.streak > 0 && rnd() < 0.55 ? Math.floor(rnd() * s.streak) : Math.floor(rnd() * 30);
      const d = new Date(Date.now() - (s.last + back) * DAY - Math.floor(rnd() * 8 * 3600000));
      activeDays.set(ymd(d), (activeDays.get(ymd(d)) || 0) + 1);
      return d;
    };
    for (let i = 0; i < s.streak; i++) { const d = new Date(Date.now() - (s.last + i) * DAY); activeDays.set(ymd(d), (activeDays.get(ymd(d)) || 0) + 1 + Math.floor(rnd() * 3)); }

    const moduleOffset = {};
    const offsetFor = (slug, mod) => (moduleOffset[`${slug}|${mod}`] ??= gauss(0.2));

    for (const slug of s.courses) {
      await Enrollment.create({ user: user._id, course: courses[slug]._id, createdAt: new Date(Date.now() - (s.last + 25) * DAY) });
      const items = contentBy[slug] || [];
      const progress = [], quizzes = [], mocks = [];
      for (const c of items) {
        const mod = c.module || "General";
        if ((c.type === "note" || c.type === "video") && rnd() < s.eng * 0.9) {
          const t = when();
          progress.push({ user: user._id, content: c._id, completed: true, createdAt: t, updatedAt: t });
        }
        if ((c.type === "quiz" || c.type === "mcq") && rnd() < s.eng) {
          const n = c.questionBank?.length || 0;
          if (!n) continue;
          for (let a = 0; a < (rnd() < 0.3 ? 2 : 1); a++) {
            const p = clamp(s.skill + offsetFor(slug, mod) + gauss(0.1) + a * 0.05, 0.05, 0.98);
            const answers = c.questionBank.map((q, qi) => {
              const ok = rnd() < p;
              const wrong = q.options.map((_, i) => i).filter((i) => i !== q.correctAnswerIndex);
              return { questionIndex: qi, selectedIndex: ok ? q.correctAnswerIndex : pick(wrong) };
            });
            const correct = answers.filter((x, qi) => x.selectedIndex === c.questionBank[qi].correctAnswerIndex).length;
            const t = when();
            quizzes.push({ user: user._id, content: c._id, scorePercent: Math.round((correct / n) * 100), correctCount: correct, totalQuestions: n, answers, createdAt: t, updatedAt: t });
          }
        }
        if (c.type === "mockTest" && rnd() < s.eng * 0.8) {
          const n = c.questionBank?.length || 0;
          if (!n) continue;
          const pos = c.positiveMarks ?? 1, neg = c.negativeMarks ?? 0.33;
          for (let a = 0; a < (rnd() < 0.25 ? 2 : 1); a++) {
            const p = clamp(s.skill + offsetFor(slug, mod) * 0.6 + gauss(0.1), 0.05, 0.97);
            const tried = clamp(0.7 + 0.25 * s.skill + gauss(0.08), 0.4, 1);
            let right = 0, wrong = 0, skip = 0;
            const answers = c.questionBank.map((q, qi) => {
              if (rnd() > tried) { skip++; return { questionIndex: qi, selectedIndex: null, status: "not-answered" }; }
              if (rnd() < p) { right++; return { questionIndex: qi, selectedIndex: q.correctAnswerIndex, status: "answered" }; }
              wrong++;
              return { questionIndex: qi, selectedIndex: pick(q.options.map((_, i) => i).filter((i) => i !== q.correctAnswerIndex)), status: "answered" };
            });
            const t = when();
            mocks.push({
              user: user._id, content: c._id, answers, totalMarks: n * pos, scoredMarks: Math.max(0, +(right * pos - wrong * neg).toFixed(2)),
              correctCount: right, wrongCount: wrong, unattemptedCount: skip, accuracy: right + wrong ? Math.round((right / (right + wrong)) * 100) : 0,
              timeTakenSeconds: Math.round((c.duration || 20) * 60 * clamp(0.5 + rnd() * 0.45, 0.4, 0.98)), violationCount: s.skill < 0.4 && rnd() < 0.3 ? 1 : 0, createdAt: t, updatedAt: t,
            });
          }
        }
      }
      if (progress.length) await UserProgress.insertMany(progress, { ordered: false });
      if (quizzes.length) await QuizAttempt.insertMany(quizzes);
      if (mocks.length) await MockTestAttempt.insertMany(mocks);
      counts.notes += progress.length; counts.quiz += quizzes.length; counts.mock += mocks.length;
    }

    // DSA code runs: some failed tries, then a pass
    const subs = [];
    const pool = [...dsaProblems].sort(() => rnd() - 0.5).slice(0, s.dsa);
    for (const pr of pool) {
      const fails = rnd() < 0.6 ? 1 + Math.floor(rnd() * 2) : 0;
      for (let i = 0; i < fails; i++) { const t = when(); subs.push({ user: user._id, content: pr._id, module: pr.module || "", passed: 1, total: 4, allPassed: false, language: rnd() < 0.7 ? "javascript" : "python", createdAt: t, updatedAt: t }); }
      const t = when();
      subs.push({ user: user._id, content: pr._id, module: pr.module || "", passed: 4, total: 4, allPassed: true, language: rnd() < 0.7 ? "javascript" : "python", createdAt: t, updatedAt: t });
    }
    if (subs.length) { await CodeSubmission.insertMany(subs); counts.code += subs.length; }
    if (pool.length) await DSAProgress.insertMany(pool.map((pr) => ({ user: user._id, content: pr._id, status: "solved" })), { ordered: false });
    const nCh = Math.min(challenges.length, Math.round(s.skill * s.eng * 6));
    for (const ch of [...challenges].sort(() => rnd() - 0.5).slice(0, nCh)) await ChallengeProgress.create({ user: user._id, content: ch._id, status: "solved", solvedAt: when() });

    // games: each student plays some games; stronger and more active students score higher
    const GAMES = [["sequence", 100], ["memory", 120], ["gates", 100], ["code", 120], ["debug", 150], ["aptitude", 100], ["quickfire", 100]];
    const played = GAMES.filter(() => rnd() < 0.35 + s.eng * 0.6);
    const gameRows = [];
    for (const [game, max] of played) {
      for (let i = 0, n = 1 + Math.floor(rnd() * 3); i < n; i++) {
        const acc = clamp(s.skill + gauss(0.15), 0.1, 1);
        const t = when();
        gameRows.push({ user: user._id, game, score: Math.round(max * acc * (0.6 + 0.4 * rnd())), accuracy: Math.round(acc * 100), timeMs: 40000 + Math.floor(rnd() * 80000), level: Math.round(acc * 10), createdAt: t, updatedAt: t });
      }
    }
    if (gameRows.length) await GameAttempt.insertMany(gameRows);

    // heatmap / streak days
    await ActivityLog.insertMany([...activeDays].map(([date, count]) => ({ user: user._id, date, count })), { ordered: false });

    // one or two doubts in a course they study
    if (s.eng > 0.3 && rnd() < 0.7) {
      const slug = s.courses.find((c) => DOUBTS[c] && facByCourse[c]);
      if (slug) {
        const title = pick(DOUBTS[slug]);
        const resolved = rnd() < 0.5;
        const t0 = new Date(Date.now() - (s.last + 1 + Math.floor(rnd() * 6)) * DAY);
        await Doubt.create({
          student: user._id, subject: slug, title, status: resolved ? "resolved" : "open", lastMessageAt: t0,
          messages: [
            { sender: user._id, senderRole: "student", text: `${title} I read the notes but I am still confused.`, createdAt: t0 },
            ...(resolved ? [{ sender: facByCourse[slug], senderRole: "faculty", text: "Good question. Re-read the related note, then try the quiz for this module. Ask again here if it is still unclear.", createdAt: new Date(+t0 + 3600000) }] : []),
          ],
        });
        counts.doubts++;
      }
    }
  }

  console.log("Demo data created:", counts);
  console.log(`Faculty logins: ${FACULTY.map((f) => f.email).join(", ")}`);
  console.log(`Student logins: <first>.<last>.pgdemo@gmail.com (e.g. aarav.sharma.pgdemo@gmail.com). Password for all: ${PASSWORD}`);
};

run()
  .catch((e) => { console.error("Seed failed:", e.message); process.exitCode = 1; })
  .finally(async () => { await mongoose.disconnect(); process.exit(); });
