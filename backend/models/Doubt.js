import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    senderRole: { type: String, enum: ["student", "faculty", "mentor"], required: true },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

const doubtSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    subject: { type: String, required: true }, // course slug, e.g. "dsa"
    topic: { type: String, default: "" },
    title: { type: String, required: true, trim: true },
    status: { type: String, enum: ["open", "resolved"], default: "open" },
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }, // strong student chosen by faculty to help
    messages: [messageSchema],
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model("Doubt", doubtSchema);
