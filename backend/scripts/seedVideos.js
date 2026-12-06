// Adds free YouTube lectures to the starter courses.
// Run once:  node scripts/seedVideos.js      (safe to re-run: skips links already added)
// The links come from public YouTube search results. Open each one once to confirm it still plays,
// and delete/replace any that are gone from Admin > Content.
import dotenv from "dotenv";
dotenv.config();
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import mongoose from "mongoose";
import Content from "../models/Content.js";

const yt = (id) => `https://www.youtube.com/watch?v=${id}`;

const VIDEOS = [
  // --- DSA
  { subject: "dsa", module: "Fundamentals", title: "Algorithms and Data Structures Tutorial - Full Course for Beginners", id: "8hly31xKli0" },
  { subject: "dsa", module: "Fundamentals", title: "Data Structures and Algorithms in Python - Full Course for Beginners", id: "pkYVOmU3MgA" },
  { subject: "dsa", module: "Complexity and Big O", title: "Data Structures and Algorithms Full Course (Big O, arrays, linked lists)", id: "0W9sY9Uf8JM" },
  // --- OOPS
  { subject: "oops", module: "OOP Basics", title: "Object Oriented Programming Complete Tutorial (Scaler)", id: "W5lt00cikjY" },
  { subject: "oops", module: "OOP Basics", title: "Python Object Oriented Programming (OOP) - Full Course for Beginners", id: "iLRZi0Gu8Go" },
  { subject: "oops", module: "OOP in Java", title: "Java OOP Full Course", id: "c611oR6A5Wg" },
  { subject: "oops", module: "OOP Basics", title: "Object-Oriented Programming Explained: OOP Concepts For Beginners", id: "Q1tXM5U8MLU" },
  // --- DBMS
  { subject: "dbms", module: "Normalization", title: "DBMS 17: Normalization in DBMS", id: "OUJuoCb5Jm0" },
  { subject: "dbms", module: "Normalization", title: "How to do database normalization (up to 3NF)", id: "UDFRhj_K508" },
  // --- OS
  { subject: "os", module: "OS Basics", title: "Operating Systems Full Course for Beginners", id: "mah3rGStOKE" },
  { subject: "os", module: "Deadlocks", title: "Complete OS Course for Placements: Booting Process and Deadlocks", id: "U08bLZfEcXg" },
  // --- CN
  { subject: "cn", module: "Networking Basics", title: "Computer Networks: The Only Course You Need", id: "1L4QxwMZtyk" },
  { subject: "cn", module: "OSI and TCP/IP", title: "Computer Networks Explained: OSI, TCP/IP, IP Addressing, Subnetting", id: "ATbouXQQ-Ks" },
  { subject: "cn", module: "OSI and TCP/IP", title: "Computer Networks Simplified: OSI and TCP/IP Models", id: "DAFooyXv2B0" },
  // --- Aptitude
  { subject: "aptitude", module: "Roadmap", title: "Aptitude Full Roadmap for Placements", id: "wmrVb7xvBK8" },
  { subject: "aptitude", module: "Quantitative Aptitude", title: "Quantitative Aptitude + Reasoning Placement Course: Syllabus Introduction", id: "CHTSzfISirY" },
  // --- Interview Prep
  { subject: "interview", module: "HR Interview", title: "Tell Me About Yourself - Interview Answers", id: "-kNAoj7DJAc" },
  { subject: "interview", module: "HR Interview", title: "10 Most Asked HR Interview Questions and Answers", id: "ijT2IzE_ylQ" },
  { subject: "interview", module: "HR Interview", title: "Common Job Interview Questions and How to Answer Them", id: "VytIm4IaqXY" },
  // --- Web Dev
  { subject: "webdev", module: "Frontend Basics", title: "Learn HTML5, CSS3 & JavaScript in One Shot", id: "ok5xxc9LhPg" },
  { subject: "webdev", module: "Full Stack", title: "Full Stack Web Development for Beginners (HTML, CSS, JS, Node.js, MongoDB)", id: "nu_pCVPKzTk" },
  { subject: "webdev", module: "Frontend Basics", title: "Front End Web Development Full Course (HTML, CSS & JavaScript)", id: "jgfq8OybWZQ" },
];

// whole playlists are saved as Resources (they open in YouTube)
const PLAYLISTS = [
  { subject: "dsa", title: "Algorithms and Data Structures Tutorial (freeCodeCamp playlist)", url: "https://www.youtube.com/playlist?list=PLMSNxvR49560IniI3AMeNyf4m174vK4Mm" },
  { subject: "dbms", title: "Database Normalization 1NF to 5NF (playlist)", url: "https://www.youtube.com/playlist?list=PLLGlmW7jT-nTr1ory9o2MgsOmmx2w8FB3" },
  { subject: "os", title: "Operating System for Placements and Interviews (playlist)", url: "https://www.youtube.com/playlist?list=PLqf9emQRQrnILKCBLpTR-YzuHQHA_6QQx" },
  { subject: "cn", title: "Computer Networking Full Course (playlist)", url: "https://www.youtube.com/playlist?list=PLWkguCWKqN9MdQXjSM5DE17NU7_RQA_MH" },
  { subject: "aptitude", title: "Quantitative Aptitude + Reasoning Complete Placement Course (playlist)", url: "https://www.youtube.com/playlist?list=PLgPJX9sVy92zlcnkSrwtwVeaCR-6zf4wV" },
  { subject: "aptitude", title: "Quantitative Aptitude Tutorials for Placements (playlist)", url: "https://www.youtube.com/playlist?list=PLpyc33gOcbVA4qXMoQ5vmhefTruk5t9lt" },
  { subject: "webdev", title: "Front End Developer Learning Path (freeCodeCamp playlist)", url: "https://www.youtube.com/playlist?list=PLWKjhJtqVAbmMuZ3saqRIBimAKIMYkt0E" },
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  let added = 0;
  let order = 0;
  for (const v of VIDEOS) {
    const url = yt(v.id);
    const r = await Content.updateOne(
      { subject: v.subject, type: "video", url },
      { $setOnInsert: { subject: v.subject, type: "video", title: v.title, url, module: v.module, source: "YouTube", order: order++ } },
      { upsert: true }
    );
    if (r.upsertedCount) added++;
  }
  for (const p of PLAYLISTS) {
    const r = await Content.updateOne(
      { subject: p.subject, type: "resource", url: p.url },
      { $setOnInsert: { subject: p.subject, type: "resource", title: p.title, url: p.url, source: "YouTube", order: order++ } },
      { upsert: true }
    );
    if (r.upsertedCount) added++;
  }
  console.log(`✅ Added ${added} new item(s) (${VIDEOS.length} videos + ${PLAYLISTS.length} playlists checked).`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exit(1);
});
