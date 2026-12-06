import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import User from "../models/User.js";
import { STUDENT_QUERY } from "../utils/roles.js";
import Course from "../models/Course.js";
import Content from "../models/Content.js";
import Doubt from "../models/Doubt.js";
import QuizAttempt from "../models/QuizAttempt.js";
import MockTestAttempt from "../models/MockTestAttempt.js";
import GameAttempt from "../models/GameAttempt.js";
import GameQuestion from "../models/GameQuestion.js";
import MistakeCard from "../models/MistakeCard.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const MODELS_DIR = path.join(here, "..", "..", "ml-service", "models");

// read the real metrics files written by the training scripts
const readMetrics = (file) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(MODELS_DIR, file), "utf8"));
  } catch {
    return null;
  }
};

let cache = { at: 0, data: null };

// GET /api/public/stats  - no login needed; only counts, no personal data
export const getPublicStats = async (req, res) => {
  try {
    if (cache.data && Date.now() - cache.at < 60000) return res.json(cache.data);

    const [students, faculty, courses, contentItems, quizzes, mocks, games, gameQs, doubtsTotal, doubtsResolved, mistakes] =
      await Promise.all([
        User.countDocuments({ ...STUDENT_QUERY }),
        User.countDocuments({ role: "faculty", approved: { $ne: false } }),
        Course.countDocuments(),
        Content.countDocuments(),
        QuizAttempt.countDocuments(),
        MockTestAttempt.countDocuments(),
        GameAttempt.countDocuments(),
        GameQuestion.countDocuments({ active: true }),
        Doubt.countDocuments(),
        Doubt.countDocuments({ status: "resolved" }),
        MistakeCard.countDocuments(),
      ]);

    const wt = readMetrics("weak_topic_metrics.json");
    const rd = readMetrics("placement_readiness_metrics.json");
    const wtBest = wt?.results?.[wt?.best];
    const rdBest = rd?.results?.[rd?.best];

    const data = {
      students,
      faculty,
      courses,
      contentItems,
      practiceAttempts: quizzes + mocks + games,
      gameQuestions: gameQs,
      doubtsTotal,
      doubtsResolved,
      mistakeCards: mistakes,
      ml: {
        weakTopicModel: wt?.best || null,
        weakTopicAccuracy: wtBest ? Math.round(wtBest.test_accuracy * 1000) / 10 : null,
        readinessModel: rd?.best || null,
        readinessMAE: rdBest?.MAE ?? null,
        readinessR2: rdBest?.R2 ?? null,
      },
      updatedAt: new Date().toISOString(),
    };
    cache = { at: Date.now(), data };
    res.json(data);
  } catch (err) {
    console.error("public stats error:", err.message);
    res.status(500).json({ message: "Could not load platform numbers" });
  }
};
