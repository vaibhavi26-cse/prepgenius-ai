// Deletes the OLD course content (notes, quizzes, MCQs, mock tests, interview questions, links, videos, PDFs)
// from every course, plus the student records that point to it. Keeps courses, users, DSA problems,
// coding challenges, resume templates, company questions and games.
//   node scripts/clearCourseContent.js          -> only shows what WOULD be deleted
//   node scripts/clearCourseContent.js --yes    -> really deletes
import dotenv from "dotenv";
dotenv.config();
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import mongoose from "mongoose";
import Content from "../models/Content.js";
import QuizAttempt from "../models/QuizAttempt.js";
import MockTestAttempt from "../models/MockTestAttempt.js";
import MistakeCard from "../models/MistakeCard.js";
import UserProgress from "../models/UserProgress.js";
import Notification from "../models/Notification.js";

const COURSE_TYPES = ["note", "pdf", "resource", "quiz", "mcq", "interviewQuestion", "mockTest", "video"];
const yes = process.argv.includes("--yes");

await mongoose.connect(process.env.MONGO_URI);
const filter = { type: { $in: COURSE_TYPES } };
const per = await Content.aggregate([{ $match: filter }, { $group: { _id: { s: "$subject", t: "$type" }, n: { $sum: 1 } } }, { $sort: { "_id.s": 1 } }]);
per.forEach((r) => console.log(`${String(r._id.s).padEnd(12)} ${String(r._id.t).padEnd(18)} ${r.n}`));
const total = per.reduce((a, r) => a + r.n, 0);
console.log(`\nTotal old course items: ${total}`);

if (!yes) {
  console.log("Nothing deleted. Run again with --yes to delete.");
} else {
  const ids = (await Content.find(filter).select("_id").lean()).map((c) => c._id);
  const r1 = await Content.deleteMany(filter);
  const r2 = await QuizAttempt.deleteMany({});
  const r3 = await MockTestAttempt.deleteMany({});
  const r4 = await MistakeCard.deleteMany({});
  const r5 = await UserProgress.deleteMany({ content: { $in: ids } });
  const r6 = await Notification.deleteMany({ content: { $in: ids } });
  console.log(`Deleted: ${r1.deletedCount} items, ${r2.deletedCount} quiz attempts, ${r3.deletedCount} mock attempts, ${r4.deletedCount} mistake cards, ${r5.deletedCount} progress rows, ${r6.deletedCount} notifications.`);
}
await mongoose.disconnect();
process.exit(0);
