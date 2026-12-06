// Add your own in-app coding problems.  Usage:  node scripts/importProblems.js ../content-pack/my_problems.json
// The JSON file format is explained in content-pack/TEMPLATE_problems.json and the Content Guide.
import dotenv from "dotenv";
dotenv.config();
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import fs from "node:fs";
import mongoose from "mongoose";
import Content from "../models/Content.js";

const file = process.argv[2];
if (!file) { console.log("Usage: node scripts/importProblems.js <path-to-json>"); process.exit(1); }
const list = JSON.parse(fs.readFileSync(file, "utf8"));
const bad = [];
list.forEach((p, i) => {
  if (!["dsa", "challenge"].includes(p.kind)) bad.push(`#${i + 1}: kind must be "dsa" or "challenge"`);
  if (!p.title || !p.description || !p.fnName || !p.starterCode) bad.push(`#${i + 1}: title, description, fnName and starterCode are required`);
  if (p.kind === "dsa" && !p.topic) bad.push(`#${i + 1}: a dsa problem needs a topic`);
  if (!Array.isArray(p.tests) || p.tests.length < 3) bad.push(`#${i + 1}: add at least 3 tests`);
  if (!["Easy", "Medium", "Hard"].includes(p.difficulty)) bad.push(`#${i + 1}: difficulty must be Easy, Medium or Hard`);
  (p.tests || []).forEach((t, j) => { if (!Array.isArray(t.args) || t.expected === undefined) bad.push(`#${i + 1} test ${j + 1}: needs "args" (a list) and "expected"`); });
});
if (bad.length) { console.log("Fix these first:\n" + bad.join("\n")); process.exit(1); }

await mongoose.connect(process.env.MONGO_URI);
for (const p of list) {
  const testCases = p.tests.map((t) => ({ args: JSON.stringify(t.args), expected: JSON.stringify(t.expected) }));
  const common = { title: p.title, difficulty: p.difficulty, body: p.description, fnName: p.fnName, starterCode: p.starterCode, testCases };
  if (p.kind === "dsa") {
    await Content.updateOne({ type: "dsaProblem", title: p.title }, { $set: { ...common, module: p.topic, moduleOrder: p.topicOrder ?? 20 }, $setOnInsert: { subject: "dsa", type: "dsaProblem" } }, { upsert: true });
  } else {
    await Content.updateOne({ type: "codingChallenge", title: p.title }, { $set: { ...common, points: p.points ?? 20 }, $setOnInsert: { subject: "dsa", type: "codingChallenge" } }, { upsert: true });
  }
}
console.log(`Imported ${list.length} problem(s).`);
await mongoose.disconnect();
