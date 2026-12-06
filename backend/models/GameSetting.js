import mongoose from "mongoose";

// Admin-controlled switches for each game
const gameSettingSchema = new mongoose.Schema(
  {
    game: { type: String, required: true, unique: true },
    enabled: { type: Boolean, default: true },
    timeLimitSec: { type: Number, default: 60 }, // Aptitude Blitz total time / Quickfire time per question
    questionCount: { type: Number, default: 10 },
  },
  { timestamps: true }
);

export default mongoose.model("GameSetting", gameSettingSchema);
