import mongoose from "mongoose";

// One question used by the placement games. Faculty/admin manage these from Admin > Games.
const gameQuestionSchema = new mongoose.Schema(
  {
    game: { type: String, enum: ["aptitude", "quickfire", "debug"], required: true, index: true },
    topic: { type: String, required: true, trim: true }, // e.g. "Percentages", "DBMS", "Loops"
    difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], default: "Medium" },
    question: { type: String, required: true, trim: true },
    code: { type: String, default: "" }, // used by "Debug the Bug"
    options: {
      type: [String],
      validate: [(v) => v.length >= 2 && v.length <= 6, "A question needs 2 to 6 options."],
    },
    answerIndex: { type: Number, required: true },
    explanation: { type: String, default: "" },
    active: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export default mongoose.model("GameQuestion", gameQuestionSchema);
