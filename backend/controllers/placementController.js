import Content from "../models/Content.js";
import DSAProgress from "../models/DSAProgress.js";
import ChallengeProgress from "../models/ChallengeProgress.js";
import User from "../models/User.js";
import { logActivity } from "../utils/logActivity.js";
import vm from "node:vm";
import CodeSubmission from "../models/CodeSubmission.js";

const ML_URL = process.env.ML_URL || "http://127.0.0.1:8000";

// students must not see the hidden tests: send only the first two as examples
const publicProblem = (p) => {
  const { testCases = [], ...rest } = p;
  return {
    ...rest,
    hasTests: testCases.length > 0,
    examples: testCases.slice(0, 2).map((t) => ({ args: t.args, expected: t.expected })),
    testCount: testCases.length,
  };
};

// run the student's JavaScript against the tests (isolated context, 1.5 s limit per test)
const judge = (code, fnName, tests) =>
  tests.map((t, i) => {
    const shown = i < 2;
    try {
      const sandbox = { __args: JSON.parse(t.args), __out: undefined, console: { log() {} } };
      const ctx = vm.createContext(sandbox, { codeGeneration: { strings: false, wasm: false } });
      vm.runInContext(`${code}\n;__out = ${fnName}(...__args);`, ctx, { timeout: 1500 });
      const got = JSON.stringify(JSON.parse(JSON.stringify(sandbox.__out ?? null)));
      const want = JSON.stringify(JSON.parse(t.expected));
      return { n: i + 1, passed: got === want, ...(shown || got === want ? { args: t.args, expected: t.expected, got } : {}) };
    } catch (e) {
      const msg = /timed out/i.test(e.message) ? "Time limit exceeded (possible infinite loop)" : e.message;
      return { n: i + 1, passed: false, error: msg, ...(shown ? { args: t.args, expected: t.expected } : {}) };
    }
  });

// saves one attempt (any language) and updates solved / points / streak; returns true when this attempt newly solved the problem
const recordAttempt = async (userId, prob, passed, total, language = "javascript") => {
  const allPassed = passed === total;
    if (prob.type === "dsaProblem") {
      await CodeSubmission.create({ user: userId, content: prob._id, module: prob.module || "", passed, total, allPassed, language });
    }
    let newlySolved = false;

    if (allPassed) {
      if (prob.type === "dsaProblem") {
        const before = await DSAProgress.findOne({ user: userId, content: String(prob._id) });
        await DSAProgress.findOneAndUpdate({ user: userId, content: String(prob._id) }, { status: "solved" }, { upsert: true });
        newlySolved = before?.status !== "solved";
        if (newlySolved) await User.findByIdAndUpdate(userId, { $inc: { points: 10 } });
      } else {
        const before = await ChallengeProgress.findOne({ user: userId, content: String(prob._id) });
        await ChallengeProgress.findOneAndUpdate({ user: userId, content: String(prob._id) }, { status: "solved", solvedAt: before?.solvedAt || new Date() }, { upsert: true });
        newlySolved = before?.status !== "solved";
        if (newlySolved) await User.findByIdAndUpdate(userId, { $inc: { points: prob.points || 20 } });
      }
      if (newlySolved) await logActivity(userId);
    } else {
      const Model = prob.type === "dsaProblem" ? DSAProgress : ChallengeProgress;
      const cur = await Model.findOne({ user: userId, content: String(prob._id) });
      if (!cur || cur.status === "not-started") {
        await Model.findOneAndUpdate({ user: userId, content: String(prob._id) }, { status: prob.type === "dsaProblem" ? "attempted" : "in-progress" }, { upsert: true });
      }
    }
  return newlySolved;
};

// POST /api/placement/run  { contentId, code }
export const runCode = async (req, res) => {
  try {
    const { contentId, code } = req.body;
    if (!contentId || typeof code !== "string" || !code.trim()) return res.status(400).json({ success: false, message: "Write some code first." });
    if (code.length > 8000) return res.status(400).json({ success: false, message: "Code is too long (max 8000 characters)." });
    const prob = await Content.findOne({ _id: contentId, type: { $in: ["dsaProblem", "codingChallenge"] } }).lean();
    if (!prob || !prob.testCases?.length) return res.status(404).json({ success: false, message: "This problem has no test cases." });

    const results = judge(code, prob.fnName, prob.testCases);
    const passed = results.filter((r) => r.passed).length;
    const allPassed = passed === results.length;
    const newlySolved = await recordAttempt(req.user._id, prob, passed, results.length, "javascript");
    res.json({ success: true, passed, total: results.length, allPassed, newlySolved, results });
  } catch (error) {
    console.error("runCode error:", error);
    res.status(500).json({ success: false, message: "Could not run your code." });
  }
};

// GET /api/placement/recommended — ML (TF-IDF + cosine similarity) picks unsolved problems similar to what the student struggles with
export const getRecommendedProblems = async (req, res) => {
  try {
    const all = await Content.find({ type: "dsaProblem", "testCases.0": { $exists: true } }).select("title module difficulty body").lean();
    const prog = await DSAProgress.find({ user: req.user._id }).lean();
    const status = {};
    prog.forEach((p) => (status[p.content.toString()] = p.status));
    const unsolved = all.filter((p) => status[p._id.toString()] !== "solved");
    if (!unsolved.length) return res.json({ success: true, method: "none", problems: [] });

    const weak = all.filter((p) => ["attempted", "revise-later"].includes(status[p._id.toString()]));
    const rank = { Easy: 0, Medium: 1, Hard: 2 };
    let picks = [], method = "difficulty-order";
    if (weak.length) {
      try {
        const r = await fetch(`${ML_URL}/recommend`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: weak.map((p) => `${p.title} ${p.module} ${p.body || ""}`).join(" "),
            documents: unsolved.map((p) => ({ id: String(p._id), type: "dsaProblem", title: p.title, text: `${p.module} ${p.body || ""}` })),
            top_k: 3,
          }),
        });
        if (r.ok) {
          const data = await r.json();
          picks = (data.results || []).map((x) => unsolved.find((p) => String(p._id) === x.id)).filter(Boolean);
          if (picks.length) method = "tf-idf-similarity";
        }
      } catch { /* ML service not running: fall back below */ }
    }
    if (!picks.length) picks = [...unsolved].sort((a, b) => rank[a.difficulty] - rank[b.difficulty]).slice(0, 3);
    res.json({ success: true, method, problems: picks.map((p) => ({ _id: p._id, title: p.title, module: p.module, difficulty: p.difficulty })) });
  } catch (error) {
    console.error("getRecommendedProblems error:", error);
    res.status(500).json({ success: false, message: "Could not load recommendations." });
  }
};
// GET /api/placement/dsa-tracker
// Returns all DSA tracker problems grouped by topic (module), each annotated
// with this user's status, plus overall + per-topic stats.
export const getDSATracker = async (req, res) => {
  try {
    const problems = await Content.find({ subject: "dsa", type: "dsaProblem" })
      .sort({ moduleOrder: 1, title: 1 })
      .lean();

    const progressDocs = await DSAProgress.find({ user: req.user._id }).lean();
    const statusMap = {};
    progressDocs.forEach((p) => {
      statusMap[p.content.toString()] = p.status;
    });

    // Group by module/topic
    const topicsMap = {};
    problems.forEach((problem) => {
      const status = statusMap[problem._id.toString()] || "not-started";
      const enriched = { ...publicProblem(problem), status };

      if (!topicsMap[problem.module]) {
        topicsMap[problem.module] = {
          module: problem.module,
          moduleOrder: problem.moduleOrder ?? 0,
          problems: [],
        };
      }
      topicsMap[problem.module].problems.push(enriched);
    });

    const topics = Object.values(topicsMap).sort(
      (a, b) => a.moduleOrder - b.moduleOrder
    );

    // Per-topic + overall stats
    let totalSolved = 0;
    const difficultyBreakdown = { Easy: 0, Medium: 0, Hard: 0 };

    topics.forEach((topic) => {
      const solvedInTopic = topic.problems.filter(
        (p) => p.status === "solved"
      ).length;
      topic.total = topic.problems.length;
      topic.solved = solvedInTopic;
      topic.progressPercent = topic.total
        ? Math.round((solvedInTopic / topic.total) * 100)
        : 0;

      topic.problems.forEach((p) => {
        if (p.status === "solved") {
          totalSolved += 1;
          if (difficultyBreakdown[p.difficulty] !== undefined) {
            difficultyBreakdown[p.difficulty] += 1;
          }
        }
      });
    });

    const totalProblems = problems.length;

    res.json({
      topics,
      stats: {
        totalProblems,
        totalSolved,
        progressPercent: totalProblems
          ? Math.round((totalSolved / totalProblems) * 100)
          : 0,
        difficultyBreakdown,
      },
    });
  } catch (err) {
    console.error("getDSATracker error:", err);
    res.status(500).json({ message: "Failed to load DSA tracker" });
  }
};

// POST /api/placement/dsa-tracker/status
// body: { contentId, status }
export const updateDSAStatus = async (req, res) => {
  try {
    const { contentId, status } = req.body;
    const validStatuses = ["not-started", "attempted", "solved", "revise-later"];

    if (!contentId || !validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid contentId or status" });
    }

    const problem = await Content.findOne({
      _id: contentId,
      type: "dsaProblem",
    });
    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }
    if (status === "solved" && problem.testCases?.length) {
      return res.status(400).json({ message: "Solve this problem in the code editor to mark it as solved." });
    }

   const updated = await DSAProgress.findOneAndUpdate(
      { user: req.user._id, content: contentId },
      { status },
      { upsert: true, new: true }
    );

    if (status === "solved") {
      await logActivity(req.user._id);
    }

    res.json({ contentId, status: updated.status });
  } catch (err) {
    console.error("updateDSAStatus error:", err);
    res.status(500).json({ message: "Failed to update status" });
  }
};
// GET /api/placement/resume-templates
export const getResumeTemplates = async (req, res) => {
  try {
    const templates = await Content.find({ subject: "placement", type: "resumeTemplate" })
      .sort({ order: 1, createdAt: 1 })
      .lean();
    res.status(200).json({ success: true, templates });
  } catch (error) {
    console.error("getResumeTemplates error:", error);
    res.status(500).json({ success: false, message: "Failed to load resume templates." });
  }
};
// GET /api/placement/companies
export const getCompanyList = async (req, res) => {
  try {
    const companies = await Content.distinct("module", {
      subject: "placement",
      type: "companyQuestion",
    });
    res.status(200).json({ success: true, companies: companies.filter(Boolean).sort() });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to load companies." });
  }
};

// GET /api/placement/company-questions?company=Amazon
export const getCompanyQuestionFiles = async (req, res) => {
  try {
    const { company } = req.query;
    if (!company) {
      return res.status(400).json({ success: false, message: "Company is required." });
    }
    const files = await Content.find({
      subject: "placement",
      type: "companyQuestion",
      module: new RegExp(`^${company}$`, "i"),
    }).sort({ subtopic: 1, createdAt: 1 });

    const grouped = { OA: [], Technical: [], HR: [] };
    files.forEach((f) => grouped[f.subtopic]?.push(f));

    res.status(200).json({ success: true, company, grouped });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to load questions." });
  }
};
// GET /api/placement/challenges
export const getChallenges = async (req, res) => {
  try {
    const challenges = await Content.find({ type: "codingChallenge" })
      .sort({ createdAt: -1 })
      .lean();

    const progressDocs = await ChallengeProgress.find({ user: req.user._id }).lean();
    const statusMap = {};
    const solvedDates = [];
    progressDocs.forEach((p) => {
      statusMap[p.content.toString()] = p.status;
      if (p.status === "solved" && p.solvedAt) solvedDates.push(p.solvedAt);
    });

    const enriched = challenges.map((c) => ({
      ...publicProblem(c),
      status: statusMap[c._id.toString()] || "not-started",
    }));

    // Streak: consecutive days (including today) with at least one solve
    const daySet = new Set(
      solvedDates.map((d) => new Date(d).toISOString().slice(0, 10))
    );
    let streak = 0;
    let cursor = new Date();
    while (daySet.has(cursor.toISOString().slice(0, 10))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    res.status(200).json({ success: true, challenges: enriched, streak });
  } catch (error) {
    console.error("getChallenges error:", error);
    res.status(500).json({ success: false, message: "Failed to load challenges." });
  }
};

// POST /api/placement/challenges/status
// body: { contentId, status }
export const updateChallengeStatus = async (req, res) => {
  try {
    const { contentId, status } = req.body;
    const validStatuses = ["not-started", "in-progress", "solved"];
    if (!contentId || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid contentId or status" });
    }

    const challenge = await Content.findOne({ _id: contentId, type: "codingChallenge" });
    if (!challenge) {
      return res.status(404).json({ success: false, message: "Challenge not found" });
    }
    if (status === "solved" && challenge.testCases?.length) {
      return res.status(400).json({ success: false, message: "Solve this challenge in the code editor to mark it as solved." });
    }

    const existing = await ChallengeProgress.findOne({ user: req.user._id, content: contentId });
    const wasAlreadySolved = existing?.status === "solved";

    const updated = await ChallengeProgress.findOneAndUpdate(
      { user: req.user._id, content: contentId },
      { status, solvedAt: status === "solved" ? new Date() : existing?.solvedAt },
      { upsert: true, new: true }
    );

    // Award points only the first time it's marked solved
    if (status === "solved" && !wasAlreadySolved) {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { points: challenge.points || 20 },
      });
      await logActivity(req.user._id);
    }
    

    res.status(200).json({ success: true, status: updated.status });
  } catch (error) {
    console.error("updateChallengeStatus error:", error);
    res.status(500).json({ success: false, message: "Failed to update status." });
  }
};

// GET /api/placement/dsa-insights
// Per-topic mastery. The same trained weak-topic model used in ML Insights (Random Forest / Gradient Boosting
// pipeline in ml-service) is asked to classify every DSA topic from the student's code submissions.
export const getDSAInsights = async (req, res) => {
  try {
    const problems = await Content.find({ type: "dsaProblem" }).select("module moduleOrder difficulty title testCases").lean();
    const prog = await DSAProgress.find({ user: req.user._id }).lean();
    const subs = await CodeSubmission.find({ user: req.user._id }).sort({ createdAt: 1 }).lean();
    const status = {};
    prog.forEach((p) => (status[p.content.toString()] = p));

    const topics = {};
    problems.forEach((p) => {
      const t = (topics[p.module] ||= { module: p.module, order: p.moduleOrder ?? 0, total: 0, solved: 0, ratios: [], last: null, unsolved: [], coded: 0, codable: 0 });
      t.total += 1;
      const hasTests = (p.testCases || []).length > 0;
      if (hasTests) t.codable += 1;
      const st = status[p._id.toString()];
      if (st?.status === "solved") t.solved += 1;
      else if (hasTests) t.unsolved.push(p);
      if (st?.updatedAt && (!t.last || st.updatedAt > t.last)) t.last = st.updatedAt;
    });
    const modOf = {};
    problems.forEach((p) => (modOf[p._id.toString()] = p.module));
    subs.forEach((s) => {
      const t = topics[modOf[s.content.toString()]];
      if (!t) return;
      t.ratios.push(s.total ? s.passed / s.total : 0);
      t.coded += 1;
      if (!t.last || s.createdAt > t.last) t.last = s.createdAt;
    });

    const rank = { Easy: 0, Medium: 1, Hard: 2 };
    const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
    const rows = Object.values(topics).sort((a, b) => a.order - b.order);
    const payload = [];
    rows.forEach((t) => {
      // solved problems that were ticked manually (no code run) count as a perfect attempt
      const manual = Math.max(0, t.solved - t.ratios.filter(Boolean).length);
      const ratios = [...t.ratios, ...Array(Math.min(manual, 5)).fill(1)];
      t.attempts = ratios.length;
      t.accuracy = mean(ratios);
      const first = ratios.slice(0, 3), recent = ratios.slice(-3);
      t.trend = ratios.length >= 2 ? mean(recent) - mean(first) : 0;
      t.days = t.last ? Math.min(60, Math.floor((Date.now() - new Date(t.last)) / 86400000)) : 60;
      if (t.attempts > 0) {
        payload.push({ topic: t.module, accuracy: Number(t.accuracy.toFixed(3)), attempts: Math.min(t.attempts, 14), avg_time_sec: 60, recent_trend: Number(t.trend.toFixed(3)), days_since_practice: t.days, notes_read_pct: t.total ? t.solved / t.total : 0 });
      }
    });

    let ml = {};
    let available = true;
    if (payload.length) {
      try {
        const r = await fetch(`${ML_URL}/predict/weak-topics`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topics: payload }), signal: AbortSignal.timeout(5000) });
        if (!r.ok) throw new Error(`ML replied ${r.status}`);
        (await r.json()).results.forEach((x) => (ml[x.topic] = x));
      } catch (err) {
        available = false;
      }
    }

    const out = rows.map((t) => {
      const m = ml[t.module];
      let level = "Not started", weakProbability = null, source = "none";
      if (t.attempts > 0) {
        if (m) { level = m.level; weakProbability = m.weak_probability; source = "ml-model"; }
        else { level = t.accuracy >= 0.75 && t.solved / t.total >= 0.5 ? "Strong" : t.accuracy >= 0.45 ? "Average" : "Weak"; source = "rule-fallback"; }
      }
      const next = [...t.unsolved].sort((a, b) => rank[a.difficulty] - rank[b.difficulty])[0];
      return {
        module: t.module, total: t.total, solved: t.solved, codable: t.codable,
        attempts: t.attempts, accuracyPct: Math.round(t.accuracy * 100), daysSincePractice: t.attempts ? t.days : null,
        level, weakProbability, source,
        next: next ? { _id: next._id, title: next.title, difficulty: next.difficulty } : null,
      };
    });

    const started = out.filter((t) => t.level !== "Not started");
    const focus = [...started].filter((t) => t.level === "Weak").sort((a, b) => (b.weakProbability ?? 0) - (a.weakProbability ?? 0))[0]
      || out.find((t) => t.level === "Not started" && t.next) || null;
    res.json({ success: true, mlAvailable: available, topics: out, focus: focus ? focus.module : null });
  } catch (error) {
    console.error("getDSAInsights error:", error);
    res.status(500).json({ success: false, message: "Could not analyse your DSA topics." });
  }
};


// GET /api/placement/tests/:id — test cases for languages that run in the student's browser (Python)
export const getProblemTests = async (req, res) => {
  try {
    const prob = await Content.findOne({ _id: req.params.id, type: { $in: ["dsaProblem", "codingChallenge"] } }).select("fnName testCases").lean();
    if (!prob?.testCases?.length) return res.status(404).json({ success: false, message: "No tests for this problem." });
    res.json({ success: true, fnName: prob.fnName, tests: prob.testCases.map((t) => ({ args: t.args, expected: t.expected })) });
  } catch { res.status(500).json({ success: false, message: "Could not load tests." }); }
};

// POST /api/placement/submit-result { contentId, language, passed, total } — result of a browser-run language
export const submitResult = async (req, res) => {
  try {
    const { contentId, language = "python" } = req.body;
    const passed = Number(req.body.passed), total = Number(req.body.total);
    const prob = await Content.findOne({ _id: contentId, type: { $in: ["dsaProblem", "codingChallenge"] } }).lean();
    if (!prob?.testCases?.length || !Number.isInteger(passed) || passed < 0 || total !== prob.testCases.length || passed > total)
      return res.status(400).json({ success: false, message: "Invalid result." });
    const newlySolved = await recordAttempt(req.user._id, prob, passed, total, ["python", "javascript"].includes(language) ? language : "python");
    res.json({ success: true, allPassed: passed === total, newlySolved });
  } catch (e) { console.error("submitResult:", e.message); res.status(500).json({ success: false, message: "Could not save the result." }); }
};

// GET /api/placement/revise/:id — ML (TF-IDF similarity) suggests the notes / videos to revise for this problem
export const getReviseSuggestions = async (req, res) => {
  try {
    const prob = await Content.findById(req.params.id).select("title module body").lean();
    if (!prob) return res.status(404).json({ success: false, message: "Problem not found." });
    const docs = await Content.find({ type: { $in: ["note", "video", "pdf"] } }).select("title type subject module body").limit(400).lean();
    if (!docs.length) return res.json({ success: true, method: "none", resources: [] });
    let resources = [], method = "tf-idf-similarity";
    try {
      const r = await fetch(`${ML_URL}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `${prob.title} ${prob.module || ""} ${prob.body || ""}`,
          documents: docs.map((d) => ({ id: String(d._id), type: d.type, title: d.title || "", text: `${d.module || ""} ${(d.body || "").slice(0, 4000)}` })),
          top_k: 4,
        }),
        signal: AbortSignal.timeout(6000),
      });
      if (!r.ok) throw new Error("ML " + r.status);
      resources = ((await r.json()).results || []).map((x) => ({ id: x.id, type: x.type, title: x.title, snippet: (x.snippets || [])[0] || "" }));
    } catch {
      method = "keyword-match";
      const words = `${prob.title} ${prob.module || ""}`.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
      resources = docs.filter((d) => words.some((w) => `${d.title} ${d.module || ""}`.toLowerCase().includes(w))).slice(0, 4).map((d) => ({ id: String(d._id), type: d.type, title: d.title, snippet: "" }));
    }
    const subj = Object.fromEntries(docs.map((d) => [String(d._id), d.subject]));
    res.json({ success: true, method, resources: resources.map((r) => ({ ...r, subject: subj[r.id] })) });
  } catch { res.status(500).json({ success: false, message: "Could not load suggestions." }); }
};
