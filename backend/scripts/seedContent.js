// Feeds ready-made content into every starter course.
// Run once:   node scripts/seedContent.js        (safe to re-run: existing items are skipped)
// For each of the 8 subjects it adds: notes (2 modules), 2 quizzes, 1 MCQ set, 1 full mock test, 5 interview questions.
import dotenv from "dotenv";
dotenv.config();
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import mongoose from "mongoose";
import Content from "../models/Content.js";
import Course from "../models/Course.js";

import dsa from "./content/dsa.js";
import oops from "./content/oops.js";
import dbms from "./content/dbms.js";
import os from "./content/os.js";
import cn from "./content/cn.js";
import aptitude from "./content/aptitude.js";
import interview from "./content/interview.js";
import webdev from "./content/webdev.js";

const SUBJECTS = [dsa, oops, dbms, os, cn, aptitude, interview, webdev];

// check every question before writing anything
const validate = () => {
  const bad = [];
  SUBJECTS.forEach((s) => {
    const sets = [...s.quizzes.map((x) => [x.title, x.qs]), ...s.mcqs.map((x) => [x.title, x.qs]), [s.mock.title, s.mock.qs]];
    sets.forEach(([title, qs]) =>
      qs.forEach((x, i) => {
        const ok =
          x.options.length >= 2 &&
          new Set(x.options).size === x.options.length &&
          Number.isInteger(x.correctAnswerIndex) &&
          x.correctAnswerIndex >= 0 &&
          x.correctAnswerIndex < x.options.length;
        if (!ok) bad.push(`${s.subject} / ${title} / Q${i + 1}`);
      })
    );
  });
  return bad;
};

const run = async () => {
  const bad = validate();
  if (bad.length) {
    console.error("Fix these questions first:\n" + bad.join("\n"));
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  const have = new Set((await Course.find().select("slug").lean()).map((c) => c.slug));

  let added = 0;
  const put = async (filter, doc) => {
    const r = await Content.updateOne(filter, { $setOnInsert: doc }, { upsert: true });
    if (r.upsertedCount) added++;
  };

  for (const s of SUBJECTS) {
    if (!have.has(s.subject)) {
      console.warn(`⚠️  Course "${s.subject}" does not exist yet. Run: node scripts/seedCourses.js  (skipping it)`);
      continue;
    }
    const subject = s.subject;
    let order = 0;
    const modName = (i) => s.modules[i].name;
    const modOrder = (i) => s.modules[i].order;

    // notes: subtopicOrder counts inside each module
    const sub = {};
    for (const n of s.notes) {
      sub[n.module] = (sub[n.module] || 0) + 1;
      await put(
        { subject, type: "note", title: n.title },
        { subject, type: "note", title: n.title, module: modName(n.module), moduleOrder: modOrder(n.module), subtopic: n.subtopic, subtopicOrder: sub[n.module], body: n.body, order: order++ }
      );
    }
    for (const z of s.quizzes) {
      await put(
        { subject, type: "quiz", title: z.title },
        { subject, type: "quiz", title: z.title, module: modName(z.module), moduleOrder: modOrder(z.module), difficulty: z.difficulty, time: z.time, questionBank: z.qs, order: order++ }
      );
    }
    for (const z of s.mcqs) {
      await put(
        { subject, type: "mcq", title: z.title },
        { subject, type: "mcq", title: z.title, module: modName(z.module), moduleOrder: modOrder(z.module), difficulty: z.difficulty, time: z.time, questionBank: z.qs, order: order++ }
      );
    }
    await put(
      { subject, type: "mockTest", title: s.mock.title },
      { subject, type: "mockTest", title: s.mock.title, module: "Mock Tests", moduleOrder: 99, duration: s.mock.duration, positiveMarks: 1, negativeMarks: 0.25, questionBank: s.mock.qs, order: order++ }
    );
    for (const iq of s.interview) {
      await put(
        { subject, type: "interviewQuestion", question: iq.question },
        { subject, type: "interviewQuestion", title: iq.question, question: iq.question, answer: iq.answer, module: modName(iq.module), moduleOrder: modOrder(iq.module), difficulty: iq.difficulty, order: order++ }
      );
    }
    console.log(`✅ ${subject}: done`);
  }

  console.log(`\nAdded ${added} new item(s).`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exit(1);
});
