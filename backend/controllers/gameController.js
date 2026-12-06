import GameAttempt from "../models/GameAttempt.js";
import GameQuestion from "../models/GameQuestion.js";
import GameSetting from "../models/GameSetting.js";
import { analyzeAttempts } from "../services/gameAnalytics.js";

const GAMES = ["sequence", "memory", "gates", "code", "aptitude", "quickfire", "debug"];
const QUESTION_GAMES = ["aptitude", "quickfire", "debug"];

// defaults used until the admin changes them
const DEFAULTS = {
  aptitude: { enabled: true, timeLimitSec: 60, questionCount: 30 },
  quickfire: { enabled: true, timeLimitSec: 15, questionCount: 10 },
  debug: { enabled: true, timeLimitSec: 0, questionCount: 6 },
};

const getSettings = async () => {
  const rows = await GameSetting.find().lean();
  const out = {};
  QUESTION_GAMES.forEach((g) => {
    out[g] = { ...DEFAULTS[g], ...(rows.find((r) => r.game === g) || {}) };
    delete out[g]._id;
    delete out[g].__v;
  });
  return out;
};

// ---------- students ----------
export const submitAttempt = async (req, res) => {
  try {
    const { game, score, accuracy, timeMs, level, rounds } = req.body;
    if (!GAMES.includes(game)) {
      return res.status(400).json({ success: false, message: "Unknown game." });
    }
    const attempt = await GameAttempt.create({
      user: req.user._id,
      game,
      score: Number(score) || 0,
      accuracy: Math.max(0, Math.min(100, Number(accuracy) || 0)),
      timeMs: Number(timeMs) || 0,
      level: Number(level) || 0,
      rounds: Array.isArray(rounds)
        ? rounds.slice(0, 60).map((r) => ({
            key: String(r.key || "").slice(0, 40),
            correct: !!r.correct,
            timeMs: Number(r.timeMs) || 0,
          }))
        : [],
    });
    res.status(201).json({ success: true, attemptId: attempt._id });
  } catch (error) {
    console.error("submitAttempt error:", error);
    res.status(500).json({ success: false, message: "Could not save your game result." });
  }
};

export const getInsights = async (req, res) => {
  try {
    const attempts = await GameAttempt.find({ user: req.user._id }).sort({ createdAt: 1 }).lean();
    res.json({ success: true, ...analyzeAttempts(attempts) });
  } catch (error) {
    console.error("getInsights error:", error);
    res.status(500).json({ success: false, message: "Could not analyse your games." });
  }
};

// which question-games are switched on + their limits + how many questions exist
export const getConfig = async (req, res) => {
  try {
    const settings = await getSettings();
    const counts = await GameQuestion.aggregate([{ $match: { active: true } }, { $group: { _id: "$game", n: { $sum: 1 } } }]);
    QUESTION_GAMES.forEach((g) => {
      settings[g].available = counts.find((c) => c._id === g)?.n || 0;
    });
    res.json({ success: true, config: settings });
  } catch (error) {
    console.error("getConfig error:", error);
    res.status(500).json({ success: false, message: "Could not load game settings." });
  }
};

// random active questions for a game (a different set every play)
export const getQuestions = async (req, res) => {
  try {
    const { game } = req.query;
    if (!QUESTION_GAMES.includes(game)) return res.status(400).json({ success: false, message: "Unknown game." });
    const settings = (await getSettings())[game];
    if (!settings.enabled) return res.status(403).json({ success: false, message: "This game is switched off by your faculty." });

    const limit = Math.min(Number(req.query.limit) || settings.questionCount, 60);
    const questions = await GameQuestion.aggregate([
      { $match: { game, active: true } },
      { $sample: { size: limit } },
      { $project: { createdBy: 0, createdAt: 0, updatedAt: 0, __v: 0, active: 0 } },
    ]);
    res.json({ success: true, questions, settings });
  } catch (error) {
    console.error("getQuestions error:", error);
    res.status(500).json({ success: false, message: "Could not load questions." });
  }
};

// ---------- faculty / admin ----------
const clean = (b) => {
  const options = (Array.isArray(b.options) ? b.options : []).map((o) => String(o).trim()).filter(Boolean);
  return {
    game: b.game,
    topic: String(b.topic || "").trim(),
    difficulty: ["Easy", "Medium", "Hard"].includes(b.difficulty) ? b.difficulty : "Medium",
    question: String(b.question || "").trim(),
    code: String(b.code || ""),
    options,
    answerIndex: Number(b.answerIndex),
    explanation: String(b.explanation || "").trim(),
    active: b.active !== false,
  };
};
const problem = (q) => {
  if (!QUESTION_GAMES.includes(q.game)) return "Choose a game.";
  if (!q.topic) return "Topic is required.";
  if (!q.question) return "Question is required.";
  if (q.options.length < 2) return "Add at least 2 options.";
  if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex >= q.options.length) return "Pick the correct option.";
  return null;
};

export const adminListQuestions = async (req, res) => {
  try {
    const filter = {};
    if (req.query.game) filter.game = req.query.game;
    if (req.query.topic) filter.topic = req.query.topic;
    if (req.query.active === "true") filter.active = true;
    if (req.query.active === "false") filter.active = false;
    if (req.query.q) filter.question = { $regex: req.query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };

    const [questions, byGame, topics, settings] = await Promise.all([
      GameQuestion.find(filter).sort({ game: 1, topic: 1, createdAt: -1 }).limit(500).lean(),
      GameQuestion.aggregate([{ $group: { _id: "$game", total: { $sum: 1 }, active: { $sum: { $cond: ["$active", 1, 0] } } } }]),
      GameQuestion.distinct("topic"),
      getSettings(),
    ]);
    res.json({ success: true, questions, byGame, topics: topics.sort(), settings });
  } catch (error) {
    console.error("adminListQuestions error:", error);
    res.status(500).json({ success: false, message: "Could not load questions." });
  }
};

export const adminCreateQuestion = async (req, res) => {
  try {
    const data = clean(req.body);
    const bad = problem(data);
    if (bad) return res.status(400).json({ success: false, message: bad });
    const q = await GameQuestion.create({ ...data, createdBy: req.user._id });
    res.status(201).json({ success: true, question: q });
  } catch (error) {
    console.error("adminCreateQuestion error:", error);
    res.status(500).json({ success: false, message: "Could not save the question." });
  }
};

export const adminUpdateQuestion = async (req, res) => {
  try {
    const data = clean(req.body);
    const bad = problem(data);
    if (bad) return res.status(400).json({ success: false, message: bad });
    const q = await GameQuestion.findByIdAndUpdate(req.params.id, data, { new: true });
    if (!q) return res.status(404).json({ success: false, message: "Question not found." });
    res.json({ success: true, question: q });
  } catch (error) {
    console.error("adminUpdateQuestion error:", error);
    res.status(500).json({ success: false, message: "Could not update the question." });
  }
};

export const adminDeleteQuestion = async (req, res) => {
  try {
    await GameQuestion.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error("adminDeleteQuestion error:", error);
    res.status(500).json({ success: false, message: "Could not delete the question." });
  }
};

// paste a JSON array of questions to add many at once
export const adminBulkImport = async (req, res) => {
  try {
    const list = Array.isArray(req.body.questions) ? req.body.questions : [];
    if (!list.length) return res.status(400).json({ success: false, message: "No questions found." });
    const good = [];
    const errors = [];
    list.slice(0, 300).forEach((raw, i) => {
      const d = clean(raw);
      const bad = problem(d);
      if (bad) errors.push(`#${i + 1}: ${bad}`);
      else good.push({ ...d, createdBy: req.user._id });
    });
    if (good.length) await GameQuestion.insertMany(good);
    res.json({ success: true, added: good.length, errors });
  } catch (error) {
    console.error("adminBulkImport error:", error);
    res.status(500).json({ success: false, message: "Import failed." });
  }
};

export const adminUpdateSetting = async (req, res) => {
  try {
    const { game } = req.params;
    if (!QUESTION_GAMES.includes(game)) return res.status(400).json({ success: false, message: "Unknown game." });
    const { enabled, timeLimitSec, questionCount } = req.body;
    const update = {};
    if (typeof enabled === "boolean") update.enabled = enabled;
    if (Number.isFinite(Number(timeLimitSec))) update.timeLimitSec = Math.max(0, Math.min(600, Number(timeLimitSec)));
    if (Number.isFinite(Number(questionCount))) update.questionCount = Math.max(3, Math.min(60, Number(questionCount)));
    await GameSetting.updateOne({ game }, { $set: update, $setOnInsert: { game } }, { upsert: true });
    res.json({ success: true, settings: await getSettings() });
  } catch (error) {
    console.error("adminUpdateSetting error:", error);
    res.status(500).json({ success: false, message: "Could not save the setting." });
  }
};
