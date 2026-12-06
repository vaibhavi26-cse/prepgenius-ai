// Facts for the role-aware AI assistant. Every number comes straight from MongoDB (never from the AI).
// The AI is only used to word the answer; if it is unavailable, plainAnswer() writes the answer from the same facts.
import User from "../models/User.js";
import { STUDENT_QUERY } from "../utils/roles.js";
import Course from "../models/Course.js";
import Content from "../models/Content.js";
import Enrollment from "../models/Enrollment.js";
import Doubt from "../models/Doubt.js";
import { evaluateAll } from "./studentEvaluator.js";
import { computeDemographics } from "./demographics.js";

const DAY = 86400000;
const countBy = (rows, key) => rows.reduce((m, r) => ((m[r[key]] = (m[r[key]] || 0) + 1), m), {});

const segmentSummary = (list) => {
  const segments = countBy(list, "segment");
  const withScore = list.filter((s) => typeof s.readiness === "number");
  return {
    segments,
    avgReadiness: withScore.length ? Math.round(withScore.reduce((a, s) => a + s.readiness, 0) / withScore.length) : null,
    inactive7Days: list.filter((s) => s.daysInactive !== null && s.daysInactive >= 7).length,
    needsHelp: list
      .filter((s) => s.segment === "Needs help")
      .sort((a, b) => (a.readiness ?? 0) - (b.readiness ?? 0))
      .slice(0, 8)
      .map((s) => ({ name: s.name, readiness: s.readiness, daysInactive: s.daysInactive, openDoubts: s.openDoubts, flags: (s.flags || []).slice(0, 2) })),
  };
};

// ---------- ADMIN: whole platform ----------
export const adminFacts = async () => {
  const [students, facultyCount, courses, enrolls, doubts, contentRows, newStudents7d, evald] = await Promise.all([
    User.countDocuments({ ...STUDENT_QUERY }),
    User.countDocuments({ role: "faculty" }),
    Course.find().populate("faculty", "name").populate("createdBy", "name").lean(),
    Enrollment.find().select("course").lean(),
    Doubt.find().select("subject status title createdAt").lean(),
    Content.aggregate([{ $group: { _id: { s: "$subject", t: "$type" }, n: { $sum: 1 } } }]),
    User.countDocuments({ ...STUDENT_QUERY, createdAt: { $gte: new Date(Date.now() - 7 * DAY) } }),
    evaluateAll(),
  ]);
  const enrolledBy = countBy(enrolls.map((e) => ({ c: String(e.course) })), "c");
  const contentBySubject = {};
  const contentByType = {};
  contentRows.forEach((r) => {
    contentBySubject[r._id.s] = (contentBySubject[r._id.s] || 0) + r.n;
    contentByType[r._id.t] = (contentByType[r._id.t] || 0) + r.n;
  });
  const openBy = countBy(doubts.filter((d) => d.status === "open"), "subject");
  return {
    totals: { students, faculty: facultyCount, courses: courses.length, publishedCourses: courses.filter((c) => c.isPublished).length, enrollments: enrolls.length, newStudentsLast7Days: newStudents7d },
    courses: courses.map((c) => ({
      title: c.title, slug: c.slug, published: c.isPublished,
      faculty: (c.faculty || []).map((f) => f.name),
      createdBy: c.createdBy?.name || null,
      enrolledStudents: enrolledBy[String(c._id)] || 0,
      contentItems: contentBySubject[c.slug] || 0,
      openDoubts: openBy[c.slug] || 0,
    })),
    contentByType,
    doubts: { total: doubts.length, open: doubts.filter((d) => d.status === "open").length, resolved: doubts.filter((d) => d.status === "resolved").length, last7Days: doubts.filter((d) => Date.now() - new Date(d.createdAt) < 7 * DAY).length },
    studentProfileStatsOfEnrolledStudents: await computeDemographics(evald.students.filter((s) => s.enrolled)),
    studentInsights: { enrolledStudents: evald.students.filter((s) => s.enrolled).length, notEnrolled: evald.students.filter((s) => !s.enrolled).length, ...segmentSummary(evald.students.filter((s) => s.enrolled)) },
  };
};

// ---------- FACULTY: only their own courses ----------
export const facultyFacts = async (user) => {
  const courses = await Course.find({ faculty: user._id }).lean();
  const slugs = courses.map((c) => c.slug);
  if (!slugs.length) return { name: user.name, courses: [], note: "No course has been assigned to this faculty member yet." };
  const [enrolls, doubts, contentRows, evald] = await Promise.all([
    Enrollment.find({ course: { $in: courses.map((c) => c._id) } }).select("course").lean(),
    Doubt.find({ subject: { $in: slugs } }).select("subject status title").sort({ createdAt: -1 }).lean(),
    Content.aggregate([{ $match: { subject: { $in: slugs } } }, { $group: { _id: { s: "$subject", t: "$type" }, n: { $sum: 1 } } }]),
    evaluateAll(),
  ]);
  const mine = evald.students.filter((s) => s.enrolled && s.courses.some((c) => slugs.includes(c.slug)));
  const enrolledBy = countBy(enrolls.map((e) => ({ c: String(e.course) })), "c");
  const content = {};
  contentRows.forEach((r) => ((content[r._id.s] = content[r._id.s] || {})[r._id.t] = r.n));
  return {
    name: user.name,
    courses: courses.map((c) => ({
      title: c.title, slug: c.slug, published: c.isPublished,
      enrolledStudents: enrolledBy[String(c._id)] || 0,
      content: content[c.slug] || {},
      openDoubts: doubts.filter((d) => d.subject === c.slug && d.status === "open").length,
    })),
    doubts: { open: doubts.filter((d) => d.status === "open").length, latestOpen: doubts.filter((d) => d.status === "open").slice(0, 5).map((d) => d.title) },
    myStudents: { total: mine.length, ...segmentSummary(mine) },
    myStudentProfileStats: await computeDemographics(mine),
  };
};

// ---------- BEFORE LOGIN: public information only ----------
export const publicFacts = async () => {
  const [courses, types] = await Promise.all([
    Course.find({ isPublished: true }).select("title description").lean(),
    Content.aggregate([{ $group: { _id: "$type", n: { $sum: 1 } } }]),
  ]);
  const n = Object.fromEntries(types.map((t) => [t._id, t.n]));
  return {
    courses: courses.map((c) => ({ title: c.title, about: c.description })),
    counts: { quizzes: n.quiz || 0, mockTests: n.mockTest || 0, dsaProblems: n.dsaProblem || 0, codingChallenges: n.codingChallenge || 0, interviewQuestions: n.interviewQuestion || 0 },
  };
};

export const PLATFORM_ABOUT = `PrepGenius AI is a free placement-preparation platform for college students.
Students join free courses (like DSA, OOPS, DBMS, OS, Networks, Aptitude, Web Development) and learn from notes, videos and PDFs.
Question types: practice quizzes (MCQ), timed mock tests, interview questions, DSA coding problems solved in an in-app code editor (JavaScript and Python), coding challenges, company-wise questions, and brain games.
Smart features: a skill map that shows which DSA topics are strong or weak, a weak-topics and readiness score on the dashboard, Mistake Garden (revise your wrong answers at the right time), a study-plan generator, an AI resume analyzer, an AI mock interview, a doubts section where faculty and strong students help, a leaderboard, and this AI assistant.
Faculty upload content, see their students and help with doubts. The admin manages courses, faculty, students and the whole platform.`;

// ---------- Plain answers (used when the AI service is busy or out of quota) ----------
const has = (q, ...w) => w.some((x) => q.includes(x));
const list = (a) => (a.length ? a.join(", ") : "none");

export const plainAnswer = (role, question, f) => {
  const q = question.toLowerCase();
  const demoKey = has(q, "male", "female", "gender", "boys", "girls") ? "gender" : has(q, "branch", "department") ? "branch" : has(q, "semester", "sem ") ? "semester" : has(q, "age", "old") ? "age" : has(q, "college") ? "college" : has(q, "city", "location", "from where") ? "city" : null;
  const demo = role === "admin" ? f.studentProfileStatsOfEnrolledStudents : role === "faculty" ? f.myStudentProfileStats : null;
  if (demoKey && demo) return `Students by ${demoKey === "age" ? "age group" : demoKey} (of ${demo.total}):\n${demo[demoKey].map((r) => `- ${r.label}: ${r.count}${r.avgReadiness !== null ? ` (average readiness ${r.avgReadiness})` : ""}`).join("\n")}`;
  if (role === "admin") {
    const t = f.totals, si = f.studentInsights;
    if (has(q, "doubt")) return `There are ${f.doubts.total} doubts in total: ${f.doubts.open} open and ${f.doubts.resolved} resolved. ${f.doubts.last7Days} were posted in the last 7 days.\n\nOpen doubts by course:\n${f.courses.map((c) => `- ${c.title}: ${c.openDoubts}`).join("\n")}`;
    if (has(q, "faculty", "teacher", "upload", "who", "created")) return `Faculty and courses:\n${f.courses.map((c) => `- ${c.title}: faculty ${list(c.faculty)}${c.createdBy ? `, created by ${c.createdBy}` : ""}, ${c.contentItems} content items`).join("\n")}`;
    if (has(q, "enrol", "student", "joined", "sign")) return `There are ${t.students} students. ${si.enrolledStudents} are enrolled in at least one course and ${si.notEnrolled} have not enrolled yet. ${t.newStudentsLast7Days} joined in the last 7 days.\n\nEnrolments per course:\n${f.courses.map((c) => `- ${c.title}: ${c.enrolledStudents}`).join("\n")}`;
    if (has(q, "risk", "help", "weak", "pattern", "insight", "struggl", "inactive")) return `Of the enrolled students, groups are: ${Object.entries(si.segments).map(([k, v]) => `${k} ${v}`).join(", ") || "none yet"}. Average readiness is ${si.avgReadiness ?? "not available yet"}/100 and ${si.inactive7Days} have been inactive for 7 days or more.\n\nStudents who need help: ${list(si.needsHelp.map((s) => `${s.name} (${s.readiness ?? "n/a"}/100)`))}.`;
    return `Platform summary: ${t.students} students, ${t.faculty} faculty, ${t.publishedCourses} published courses, ${t.enrollments} enrolments. ${f.doubts.open} doubts are open. ${si.needsHelp.length} students currently need help.`;
  }
  if (role === "faculty") {
    if (!f.courses.length) return "No course is assigned to you yet. Ask the admin to assign one.";
    const ms = f.myStudents;
    if (has(q, "doubt")) return `You have ${f.doubts.open} open doubts.\n${f.courses.map((c) => `- ${c.title}: ${c.openDoubts}`).join("\n")}${f.doubts.latestOpen.length ? `\n\nLatest: ${f.doubts.latestOpen.join("; ")}` : ""}`;
    if (has(q, "risk", "help", "weak", "struggl", "inactive", "pattern", "insight")) return `Among your ${ms.total} students: ${Object.entries(ms.segments).map(([k, v]) => `${k} ${v}`).join(", ") || "no data yet"}. ${ms.inactive7Days} have been inactive for 7 days or more.\n\nNeed help: ${list(ms.needsHelp.map((s) => `${s.name} (${s.readiness ?? "n/a"}/100)`))}.`;
    return `Your courses:\n${f.courses.map((c) => `- ${c.title}: ${c.enrolledStudents} students, ${c.openDoubts} open doubts`).join("\n")}\n\nYou have ${ms.total} students in total and ${ms.needsHelp.length} of them need help.`;
  }
  if (has(q, "feature", "do", "what", "about", "platform", "help")) return PLATFORM_ABOUT;
  return PLATFORM_ABOUT;
};

// Instant answers for the common visitor questions (no AI call, so the landing-page helper replies at once)
export const quickPublicAnswer = (question, f) => {
  const q = question.toLowerCase();
  const courses = f.courses.length ? f.courses.map((c) => c.title).join(", ") : "DSA, OOPS, DBMS, OS, Networks, Aptitude and Web Development";
  if (has(q, "free", "cost", "price", "paid", "money", "fee")) return "Yes, PrepGenius AI is **free for students**. Sign up, join any course and start learning right away. 🎉";
  if (has(q, "type of question", "types of question", "kind of question", "question type", "questions are there", "what questions")) return `You get many kinds of practice:\n- **Quizzes** (MCQ) after each topic: ${f.counts.quizzes} available\n- **Mock tests** with a timer: ${f.counts.mockTests} available\n- **Interview questions** by topic: ${f.counts.interviewQuestions}\n- **DSA coding problems** you solve in our own code editor (JavaScript and Python): ${f.counts.dsaProblems}\n- **Coding challenges** for extra points: ${f.counts.codingChallenges}\n- **Brain games** for aptitude and logic 🧠`;
  if (has(q, "course", "subject", "learn", "topics")) return `You can join these courses for free: **${courses}**. Each has notes, videos, quizzes and mock tests.`;
  if (has(q, "feature", "what can", "what do", "offer", "include")) return "Here is what you get:\n- 📚 Free courses with notes, videos and quizzes\n- 💻 A DSA code editor with a skill map that shows your strong and weak topics\n- 🌱 Mistake Garden: revise your wrong answers at the right time\n- 🎯 Mock tests, a study-plan maker and an AI resume analyzer\n- 🎤 AI mock interviews\n- 🙋 A doubts section where faculty and strong students help you\n- 🏆 A leaderboard to see your rank";
  if (has(q, "sign up", "signup", "register", "start", "join", "login", "log in", "how do i", "get started")) return "Getting started is easy: click **Get started free**, create your account, join a course and begin. It takes less than a minute! 🚀";
  if (has(q, "what is", "what's", "about", "who", "platform", "prepgenius")) return PLATFORM_ABOUT;
  return null;
};
