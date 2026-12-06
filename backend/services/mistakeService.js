import MistakeCard from "../models/MistakeCard.js";

// Leitner boxes: days until the next review for box 0..5
const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
const addDays = (box) => new Date(Date.now() + INTERVAL_DAYS[box] * 86400000);

// Called after every quiz / MCQ / mock test submit.
//  - wrong answers  -> plant a seedling (or knock an existing plant back to box 0)
//  - correct answers on a question that is already in the garden -> plant grows one box
export const syncMistakes = async ({ userId, content, wrongIndexes, rightIndexes }) => {
  try {
    const now = new Date();

    for (const i of wrongIndexes) {
      const q = content.questionBank[i];
      if (!q) continue;
      await MistakeCard.findOneAndUpdate(
        { user: userId, content: content._id, questionIndex: i },
        {
          $set: {
            subject: content.subject,
            module: content.module || "General",
            source: content.type,
            questionText: q.questionText,
            options: q.options,
            correctAnswerIndex: q.correctAnswerIndex,
            box: 0,
            lastReviewedAt: now,
            nextReviewAt: now,
          },
          $inc: { timesWrong: 1 },
        },
        { upsert: true }
      );
    }

    if (rightIndexes.length) {
      const cards = await MistakeCard.find({
        user: userId,
        content: content._id,
        questionIndex: { $in: rightIndexes },
      });
      for (const c of cards) {
        c.box = Math.min(5, c.box + 1);
        c.timesRight += 1;
        c.lastReviewedAt = now;
        c.nextReviewAt = addDays(c.box);
        await c.save();
      }
    }
  } catch (err) {
    // the garden must never break a quiz submit
    console.error("syncMistakes failed:", err.message);
  }
};

export { INTERVAL_DAYS, addDays };