// Retrieval for the AI assistant: find the most relevant notes in the student's own courses
// with the TF-IDF recommender, and describe the student's weak topics.
import Content from "../models/Content.js";
import Enrollment from "../models/Enrollment.js";
import { computeStudentData } from "./studentEvaluator.js";

const ML_URL = process.env.ML_URL || "http://127.0.0.1:8000";

export const retrieveCourseContext = async (userId, query, topK = 3) => {
  try {
    const enrollments = await Enrollment.find({ user: userId }).populate("course", "slug");
    const slugs = enrollments.filter((e) => e.course).map((e) => e.course.slug);
    const filter = { type: { $in: ["note", "pdf", "interviewQuestion"] } };
    if (slugs.length) filter.subject = { $in: slugs };

    const items = await Content.find(filter).select("title question type subject body").limit(250).lean();
    if (!items.length) return [];
    const byId = {};
    items.forEach((i) => (byId[String(i._id)] = i));

    const r = await fetch(`${ML_URL}/recommend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query,
        top_k: topK,
        documents: items.map((i) => ({
          id: String(i._id),
          type: i.type,
          title: i.title || i.question || "",
          text: (i.body || i.answer || "").slice(0, 1500),
        })),
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) return [];
    const data = await r.json();
    return data.results
      .filter((x) => x.score >= 0.08)
      .map((x) => ({
        title: x.title,
        subject: byId[x.id]?.subject,
        snippets: x.snippets || [],
        score: x.score,
      }));
  } catch (err) {
    console.error("RAG retrieval skipped:", err.message);
    return [];
  }
};

// a short description of the student for prompts
export const describeStudent = async (userId) => {
  try {
    const d = await computeStudentData(userId);
    if (!d.enrolled) return { courses: [], weak: [], quizAccuracy: null, text: "" };
    const weak = d.topics
      .filter((t) => t.accuracy < 50)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 5);
    const text =
      `Enrolled courses: ${d.courses.map((c) => c.title).join(", ")}. ` +
      (weak.length ? `Weakest topics (quiz/mock accuracy): ${weak.map((t) => `${t.module} in ${t.subject} (${t.accuracy}%)`).join("; ")}. ` : "") +
      (d.counts.quizzes ? `Average quiz accuracy: ${Math.round(d.features.quiz_accuracy)}%.` : "");
    return { courses: d.courses.map((c) => c.title), weak, quizAccuracy: d.features.quiz_accuracy, text };
  } catch (err) {
    console.error("describeStudent skipped:", err.message);
    return { courses: [], weak: [], quizAccuracy: null, text: "" };
  }
};
