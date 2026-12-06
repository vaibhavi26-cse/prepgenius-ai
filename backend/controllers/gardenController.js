import MistakeCard from "../models/MistakeCard.js";
import { addDays } from "../services/mistakeService.js";
import Content from "../models/Content.js";

const ML_URL = process.env.ML_URL || "http://127.0.0.1:8000";

// GET /api/garden: every plant the student has
export const getGarden = async (req, res) => {
  try {
    const cards = await MistakeCard.find({ user: req.user._id })
      .select("subject module source questionText box timesWrong timesRight nextReviewAt")
      .sort({ subject: 1, module: 1, createdAt: 1 })
      .lean();
    const now = Date.now();
    const plants = cards.map((c) => ({
      ...c,
      due: new Date(c.nextReviewAt).getTime() <= now,
    }));
    res.json({ success: true, plants });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to load garden." });
  }
};

// GET /api/garden/practice: up to 10 plants that need water (answers NOT sent)
export const getPractice = async (req, res) => {
  try {
    const cards = await MistakeCard.find({
      user: req.user._id,
      nextReviewAt: { $lte: new Date() },
    })
      .sort({ box: 1, nextReviewAt: 1 })
      .limit(10)
      .select("subject module questionText options box")
      .lean();
    res.json({ success: true, cards });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to load practice." });
  }
};

// POST /api/garden/:id/water  { selectedIndex }
export const waterPlant = async (req, res) => {
  try {
    const card = await MistakeCard.findOne({ _id: req.params.id, user: req.user._id });
    if (!card) return res.status(404).json({ success: false, message: "Plant not found." });

    const correct = req.body.selectedIndex === card.correctAnswerIndex;
    if (correct) {
      card.box = Math.min(5, card.box + 1); // grows
      card.timesRight += 1;
    } else {
      card.box = 0; // wilts back to a seedling
      card.timesWrong += 1;
    }
    card.lastReviewedAt = new Date();
    card.nextReviewAt = addDays(card.box);
    await card.save();

    res.json({
      success: true,
      correct,
      correctAnswerIndex: card.correctAnswerIndex,
      box: card.box,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to water plant." });
  }
};
// GET /api/garden/:id/help: question + correct answer + notes/videos that explain it
export const getPlantHelp = async (req, res) => {
  try {
    const card = await MistakeCard.findOne({ _id: req.params.id, user: req.user._id }).lean();
    if (!card) return res.status(404).json({ success: false, message: "Plant not found." });

    const answerText = card.options?.[card.correctAnswerIndex] || "";

    const docs = await Content.find({
      subject: card.subject,
      type: { $in: ["note", "video"] },
    })
      .select("title type body module")
      .lean();

    const documents = docs.map((d) => ({
      id: String(d._id),
      type: d.type,
      title: d.title || "",
      text: (d.body || "").slice(0, 6000),
    }));

    let resources = [];
    try {
      const r = await fetch(`${ML_URL}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `${card.questionText} ${answerText}`,
          documents,
          top_k: 4,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) throw new Error(`ML replied ${r.status}`);
      resources = (await r.json()).results;
    } catch (err) {
      console.error("Recommender unavailable:", err.message);
      // fallback: same-module content, no snippets
      resources = docs
        .filter((d) => d.module === card.module)
        .slice(0, 3)
        .map((d) => ({ id: String(d._id), type: d.type, title: d.title, score: 0, snippets: [] }));
    }

    res.json({
      success: true,
      subject: card.subject,
      module: card.module,
      question: card.questionText,
      options: card.options,
      correctAnswerIndex: card.correctAnswerIndex,
      answer: answerText,
      resources,
    });
  } catch (error) {
    console.error("getPlantHelp error:", error);
    res.status(500).json({ success: false, message: "Failed to load help." });
  }
};

// GET /api/garden/flashcards: the student's mistakes as flip cards
export const getFlashcards = async (req, res) => {
  try {
    const cards = await MistakeCard.find({ user: req.user._id })
      .sort({ box: 1, nextReviewAt: 1 })
      .limit(30)
      .lean();
    res.json({
      success: true,
      cards: cards.map((c) => ({
        _id: c._id,
        subject: c.subject,
        module: c.module,
        box: c.box,
        front: c.questionText,
        back: c.options?.[c.correctAnswerIndex] || "",
      })),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to load flashcards." });
  }
};
// POST /api/garden/:id/review  { knew: true | false }
export const reviewPlant = async (req, res) => {
  try {
    const card = await MistakeCard.findOne({ _id: req.params.id, user: req.user._id });
    if (!card) return res.status(404).json({ success: false, message: "Plant not found." });

    if (req.body.knew) {
      card.box = Math.min(5, card.box + 1);
      card.timesRight += 1;
      card.nextReviewAt = addDays(card.box);
    } else {
      card.box = Math.max(0, card.box - 1);
      card.timesWrong += 1;
      card.nextReviewAt = new Date(Date.now() + 86400000); // see it again tomorrow
    }
    card.lastReviewedAt = new Date();
    await card.save();

    res.json({ success: true, box: card.box, nextReviewAt: card.nextReviewAt });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to save review." });
  }
};

// GET /api/garden/summary: for reminders (badge + dashboard banner)
export const getSummary = async (req, res) => {
  try {
    const now = new Date();
    const [total, due, next] = await Promise.all([
      MistakeCard.countDocuments({ user: req.user._id }),
      MistakeCard.countDocuments({ user: req.user._id, nextReviewAt: { $lte: now } }),
      MistakeCard.findOne({ user: req.user._id, nextReviewAt: { $gt: now } })
        .sort({ nextReviewAt: 1 })
        .select("nextReviewAt")
        .lean(),
    ]);
    res.json({ success: true, total, due, nextDueAt: next?.nextReviewAt || null });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to load summary." });
  }
};