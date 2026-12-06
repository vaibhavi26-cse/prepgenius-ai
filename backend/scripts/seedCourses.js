import dotenv from "dotenv";
dotenv.config();
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import mongoose from "mongoose";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import User from "../models/User.js";

// slug MUST match the old "subject" names so existing notes/quizzes stay attached
const STARTERS = [
  { slug: "dsa", title: "DSA", description: "Data Structures & Algorithms", icon: "🧩", color: "yellow" },
  { slug: "oops", title: "OOPS", description: "Object Oriented Programming", icon: "🔷", color: "sky" },
  { slug: "dbms", title: "DBMS", description: "Database Management Systems", icon: "🗄️", color: "mint" },
  { slug: "os", title: "OS", description: "Operating Systems", icon: "⚙️", color: "orange" },
  { slug: "cn", title: "CN", description: "Computer Networks", icon: "🌐", color: "sky" },
  { slug: "aptitude", title: "Aptitude", description: "Quantitative & Logical", icon: "🧮", color: "coral" },
  { slug: "interview", title: "Interview Prep", description: "HR & Technical Skills", icon: "🎯", color: "pink" },
  { slug: "webdev", title: "Web Dev", description: "Frontend & Backend Dev", icon: "💻", color: "mint" },
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB.");

  // create each course only if it does not exist (re-running is safe)
  for (const c of STARTERS) {
    await Course.updateOne(
      { slug: c.slug },
      { $setOnInsert: { ...c, isPublished: true } },
      { upsert: true }
    );
  }
  console.log(`✅ ${STARTERS.length} starter courses ready.`);

  // enroll all existing students in all starter courses so nothing breaks
  const users = await User.find({ isAdmin: { $ne: true } }).select("_id");
  const courses = await Course.find({ slug: { $in: STARTERS.map((s) => s.slug) } }).select("_id");
  const ops = [];
  users.forEach((u) =>
    courses.forEach((c) =>
      ops.push({
        updateOne: {
          filter: { user: u._id, course: c._id },
          update: { $setOnInsert: { user: u._id, course: c._id } },
          upsert: true,
        },
      })
    )
  );
  if (ops.length) await Enrollment.bulkWrite(ops);
  console.log(`✅ Enrolled ${users.length} existing student(s) in the starter courses.`);

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});