import mongoose from "mongoose";

// One "plant" = one question the student got wrong
const MistakeCardSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: mongoose.Schema.Types.ObjectId, ref: "Content", required: true },
    questionIndex: { type: Number, required: true },

    // snapshot, so the plant still works if the admin edits the quiz later
    subject: { type: String },
    module: { type: String, default: "General" },
    source: { type: String, enum: ["quiz", "mcq", "mockTest"] },
    questionText: { type: String, required: true },
    options: [{ type: String }],
    correctAnswerIndex: { type: Number, required: true },

    // spaced repetition: box 0 = just wrong (seedling) ... box 5 = fully grown tree
    box: { type: Number, default: 0, min: 0, max: 5 },
    timesWrong: { type: Number, default: 1 },
    timesRight: { type: Number, default: 0 },
    lastReviewedAt: { type: Date, default: Date.now },
    nextReviewAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

MistakeCardSchema.index({ user: 1, content: 1, questionIndex: 1 }, { unique: true });

export default mongoose.model("MistakeCard", MistakeCardSchema);