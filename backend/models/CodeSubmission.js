import mongoose from "mongoose";

// One run of a student's code on a DSA problem. Used to measure mastery per topic.
const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    content: { type: mongoose.Schema.Types.ObjectId, ref: "Content", required: true },
    module: { type: String, default: "" }, // DSA topic, e.g. "Arrays"
    passed: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    allPassed: { type: Boolean, default: false },
    language: { type: String, default: "javascript" },
  },
  { timestamps: true }
);

export default mongoose.model("CodeSubmission", schema);
