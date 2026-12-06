import mongoose from "mongoose";

const roundSchema = new mongoose.Schema(
  {
    key: { type: String, default: "" }, // category of the round, e.g. "geometric", "XOR", "recursion"
    correct: { type: Boolean, default: false },
    timeMs: { type: Number, default: 0 },
  },
  { _id: false }
);

const gameAttemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    game: { type: String, enum: ["sequence", "memory", "gates", "code", "aptitude", "quickfire", "debug"], required: true },
    score: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 }, // 0-100
    timeMs: { type: Number, default: 0 },
    level: { type: Number, default: 0 },
    rounds: [roundSchema],
  },
  { timestamps: true }
);

export default mongoose.model("GameAttempt", gameAttemptSchema);
