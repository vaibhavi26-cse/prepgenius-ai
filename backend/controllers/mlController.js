import Content from "../models/Content.js";
import Enrollment from "../models/Enrollment.js";
import QuizAttempt from "../models/QuizAttempt.js";
import MockTestAttempt from "../models/MockTestAttempt.js";
import UserProgress from "../models/UserProgress.js";

const ML_URL = process.env.ML_URL || "http://127.0.0.1:8000";
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const mean = (arr) => arr.reduce((s, x) => s + x, 0) / arr.length;
// words that carry meaning (so "Module 3: Binary Trees" matches a video called "Binary Tree basics")
const words = (txt = "") =>
  (txt.toLowerCase().match(/[a-z0-9+#]{3,}/g) || [])
    .filter((w) => !["module", "the", "and", "for", "with", "basics", "intro", "course", "full"].includes(w))
    .map((w) => w.replace(/s$/, ""));

// For each weak/average topic: best-matching VIDEOS first, then notes.
// Only videos that exist in our own database are suggested (nothing external).
const addSuggestions = async (topics) => {
  for (const t of topics) {
    if (t.level === "strong") {
      t.suggestions = [];
      continue;
    }
    const items = await Content.find({ subject: t.subject, type: { $in: ["note", "video"] } })
      .select("title type module subtopic url")
      .limit(200)
      .lean();

    const want = new Set([...words(t.module), ...words(t.topic)]);
    const score = (i) => {
      let sc = 0;
      if (t.module && i.module && i.module === t.module) sc += 5; // same module = strongest signal
      words(`${i.title} ${i.module || ""} ${i.subtopic || ""}`).forEach((w) => want.has(w) && (sc += 2));
      return sc;
    };
    const ranked = items.map((i) => ({ i, sc: score(i) })).sort((a, b) => b.sc - a.sc);

    const matchedVideos = ranked.filter((r) => r.i.type === "video" && r.sc > 0).map((r) => r.i);
    const anyVideos = ranked.filter((r) => r.i.type === "video").map((r) => r.i);
    const videos = (matchedVideos.length ? matchedVideos : anyVideos).slice(0, 3);
    const notes = ranked.filter((r) => r.i.type === "note" && r.sc > 0).map((r) => r.i).slice(0, 2);

    t.suggestions = [...videos, ...notes].map((i) => ({
      id: i._id,
      type: i.type,
      title: i.title,
      matched: i.type === "video" ? matchedVideos.includes(i) : true,
    }));
  }
  return topics;
};

// GET /api/ml/weak-topics
export const getWeakTopics = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. only the courses this student joined
    const enrollments = await Enrollment.find({ user: userId }).populate(
      "course",
      "slug title"
    );
    const courseTitle = {};
    enrollments.forEach((e) => {
      if (e.course) courseTitle[e.course.slug] = e.course.title;
    });
    const slugs = Object.keys(courseTitle);
    if (!slugs.length) {
      return res.json({ success: true, available: true, topics: [] });
    }

    // 2. content in those courses, indexed by id
    const contents = await Content.find({
      subject: { $in: slugs },
      type: { $in: ["note", "quiz", "mcq", "mockTest"] },
    }).select("subject module type");

    const info = {};
    const notesTotal = {};
    const topicKey = (c) => `${c.subject}||${c.module || "General"}`;
    contents.forEach((c) => {
      info[String(c._id)] = c;
      if (c.type === "note") {
        const k = topicKey(c);
        notesTotal[k] = (notesTotal[k] || 0) + 1;
      }
    });
    const ids = contents.map((c) => c._id);

    // 3. the student's real activity
    const [quizAttempts, mockAttempts, progress] = await Promise.all([
      QuizAttempt.find({ user: userId, content: { $in: ids } }),
      MockTestAttempt.find({ user: userId, content: { $in: ids } }),
      UserProgress.find({ user: userId, content: { $in: ids } }),
    ]);

    // 4. group attempts by topic
    const topics = {};
    const add = (contentId, acc, timePerQ, at) => {
      const c = info[String(contentId)];
      if (!c) return;
      const k = topicKey(c);
      if (!topics[k]) {
        topics[k] = { subject: c.subject, module: c.module || "General", rows: [] };
      }
      topics[k].rows.push({ acc, timePerQ, at: new Date(at || Date.now()) });
    };

    quizAttempts.forEach((a) =>
      add(a.content, (a.scorePercent || 0) / 100, null, a.createdAt)
    );
    mockAttempts.forEach((a) => {
      const totalQ =
        (a.correctCount || 0) + (a.wrongCount || 0) + (a.unattemptedCount || 0);
      const acc = a.totalMarks > 0 ? clamp(a.scoredMarks / a.totalMarks, 0, 1) : 0;
      const tpq = totalQ > 0 && a.timeTakenSeconds ? a.timeTakenSeconds / totalQ : null;
      add(a.content, acc, tpq, a.createdAt);
    });

    const notesDone = {};
    progress.forEach((p) => {
      const c = info[String(p.content)];
      if (c && c.type === "note") {
        const k = topicKey(c);
        notesDone[k] = (notesDone[k] || 0) + 1;
      }
    });

    // 5. turn each topic into the 6 numbers the model was trained on
    const payload = [];
    const meta = {};
    Object.entries(topics).forEach(([k, t]) => {
      const rows = t.rows.sort((a, b) => a.at - b.at);
      const accs = rows.map((r) => r.acc);
      const times = rows.map((r) => r.timePerQ).filter((x) => x != null);
      const last = rows[rows.length - 1];

      const trend =
        accs.length >= 2
          ? clamp(accs[accs.length - 1] - mean(accs.slice(0, -1)), -0.5, 0.5)
          : 0;
      const days = Math.max(
        0,
        Math.floor((Date.now() - last.at.getTime()) / 86400000)
      );
      const nTotal = notesTotal[k] || 0;
      const label = `${courseTitle[t.subject]} · ${t.module}`;

      payload.push({
        topic: label,
        accuracy: Number(mean(accs).toFixed(3)),
        attempts: Math.min(rows.length, 14),
        avg_time_sec: times.length ? Number(mean(times).toFixed(1)) : 60,
        recent_trend: Number(trend.toFixed(3)),
        days_since_practice: Math.min(days, 60),
        notes_read_pct: nTotal ? clamp((notesDone[k] || 0) / nTotal, 0, 1) : 0,
      });
      meta[label] = {
        subject: t.subject,
        courseTitle: courseTitle[t.subject],
        module: t.module,
        accuracyPct: Math.round(mean(accs) * 100),
        attempts: rows.length,
      };
    });

    if (!payload.length) {
      return res.json({ success: true, available: true, topics: [] });
    }

    // 6. ask the Python model
    let results;
    try {
      const r = await fetch(`${ML_URL}/predict/weak-topics`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topics: payload }),
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) throw new Error(`ML service replied ${r.status}`);
      results = (await r.json()).results;
      } catch (err) {
      console.error("ML service unavailable:", err.message);
      return res.json({ success: true, available: false, topics: [] });
    }

    const out = results.map((r) => ({ ...r, ...meta[r.topic] }));
    res.json({ success: true, available: true, topics: await addSuggestions(out) });
  } catch (error) {
    console.error("getWeakTopics error:", error);
    res.status(500).json({ success: false, message: "Failed to analyse topics." });
  }
};
// GET /api/ml/readiness
export const getReadiness = async (req, res) => {
  try {
    const userId = req.user._id;

    const enrollments = await Enrollment.find({ user: userId }).populate("course", "slug");
    const slugs = enrollments.filter((e) => e.course).map((e) => e.course.slug);
    if (!slugs.length) {
      return res.json({ success: true, available: true, enrolled: false });
    }

    const contents = await Content.find({
      subject: { $in: slugs },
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

    // 1. overall progress
    const doneQuiz = new Set(quizAttempts.map((a) => String(a.content)));
    const doneMock = new Set(mockAttempts.map((a) => String(a.content)));
    const progress_pct = contents.length
      ? clamp(((progress.length + doneQuiz.size + doneMock.size) / contents.length) * 100, 0, 100)
      : 0;

    // 2. quiz accuracy
    const quiz_accuracy = quizAttempts.length
      ? mean(quizAttempts.map((a) => a.scorePercent || 0))
      : 0;

    // 3 + 4. mock tests
    const mockScores = mockAttempts.map((a) =>
      a.totalMarks > 0 ? clamp((a.scoredMarks / a.totalMarks) * 100, 0, 100) : 0
    );
    const mocks_taken = Math.min(mockAttempts.length, 15);
    const mock_score = mockScores.length ? mean(mockScores) : 0;

    // 5. streak = consecutive days with any activity (today or up to yesterday)
    const days = new Set();
    [...quizAttempts, ...mockAttempts].forEach((a) =>
      days.add(new Date(a.createdAt).toDateString())
    );
    progress.forEach((p) => days.add(new Date(p.updatedAt || p.createdAt).toDateString()));
    let streak_days = 0;
    const cursor = new Date();
    if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
    while (days.has(cursor.toDateString()) && streak_days < 30) {
      streak_days++;
      cursor.setDate(cursor.getDate() - 1);
    }

    // 6. notes read
    const notes = contents.filter((c) => c.type === "note");
    const notesDone = progress.filter((p) => info[String(p.content)]?.type === "note").length;
    const notes_read_pct = notes.length ? clamp((notesDone / notes.length) * 100, 0, 100) : 0;

    // 7. weak topic ratio = share of attempted topics under 50% accuracy
    const byTopic = {};
    const addAcc = (contentId, acc) => {
      const c = info[String(contentId)];
      if (!c) return;
      const k = `${c.subject}||${c.module || "General"}`;
      (byTopic[k] = byTopic[k] || []).push(acc);
    };
    quizAttempts.forEach((a) => addAcc(a.content, (a.scorePercent || 0) / 100));
    mockAttempts.forEach((a, i) => addAcc(a.content, mockScores[i] / 100));
    const topicAvgs = Object.values(byTopic).map(mean);
    const weak_topic_ratio = topicAvgs.length
      ? topicAvgs.filter((x) => x < 0.5).length / topicAvgs.length
      : 0.5;

    const features = {
      progress_pct: Number(progress_pct.toFixed(1)),
      quiz_accuracy: Number(quiz_accuracy.toFixed(1)),
      mocks_taken,
      mock_score: Number(mock_score.toFixed(1)),
      streak_days,
      notes_read_pct: Number(notes_read_pct.toFixed(1)),
      weak_topic_ratio: Number(weak_topic_ratio.toFixed(3)),
    };

    // ask the Python model
    let result;
    try {
      const r = await fetch(`${ML_URL}/predict/readiness`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(features),
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) throw new Error(`ML service replied ${r.status}`);
      result = await r.json();
    } catch (err) {
      console.error("Readiness ML unavailable:", err.message);
      return res.json({ success: true, available: false });
    }

    // plain-language "what's holding you back"
    const tips = [];
    if (features.mocks_taken < 3) tips.push("Take more mock tests (aim for 3+).");
    if (features.quiz_accuracy < 60) tips.push("Quiz accuracy is low. Revise your weak topics.");
    if (features.notes_read_pct < 50) tips.push("Read more of the course notes.");
    if (features.streak_days < 3) tips.push("Study a little every day to build a streak.");
    if (features.progress_pct < 50) tips.push("Finish more of your enrolled course content.");
    if (features.weak_topic_ratio > 0.4) tips.push("Too many weak topics. Practise them first.");

    res.json({
      success: true,
      available: true,
      enrolled: true,
      readiness: result.readiness,
      band: result.band,
      features,
      tips: tips.slice(0, 4),
    });
  } catch (error) {
    console.error("getReadiness error:", error);
    res.status(500).json({ success: false, message: "Failed to compute readiness." });
  }
};