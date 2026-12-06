import dotenv from "dotenv";
dotenv.config();
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import contentRoutes from "./routes/contentRoutes.js";
import placementRoutes from "./routes/placementRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import studyPlanRoutes from "./routes/studyPlanRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import searchRoutes from "./routes/searchRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import dashboardGoalRoutes from "./routes/dashboardGoalRoutes.js";
import courseRoutes from "./routes/courseRoutes.js";
import mlRoutes from "./routes/mlRoutes.js";
import gardenRoutes from "./routes/gardenRoutes.js";
import { startRevisionReminders, sendRevisionReminders } from "./services/revisionReminder.js";
import importRoutes from "./routes/importRoutes.js";
import doubtRoutes from "./routes/doubtRoutes.js";
import gameRoutes from "./routes/gameRoutes.js";
import facultyRoutes from "./routes/facultyRoutes.js";
import platformRoutes from "./routes/platformRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import leaderboardRoutes from "./routes/leaderboardRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

// PASTE YOUR MONGODB LINK DIRECTLY BETWEEN THE QUOTES BELOW:
const MONGO_URI = process.env.MONGO_URI;

// Connect to your MongoDB cloud database
// Connection is cached so it also works on Vercel (serverless: many short-lived instances)
let dbPromise = null;
const connectDB = () => {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!dbPromise) {
    dbPromise = mongoose
      .connect(MONGO_URI, { serverSelectionTimeoutMS: 8000 })
      .then(() => console.log("✅ Connected to MongoDB Atlas successfully."))
      .catch((err) => { dbPromise = null; console.error("❌ Database connection error:", err.message); throw err; });
  }
  return dbPromise;
};
connectDB().catch(() => {});

// MIDDLEWARE PIPELINES
app.use(cors());
// make sure the DB is ready before any API route runs (needed on serverless)
app.use(async (req, res, next) => {
  try { await connectDB(); next(); } catch { res.status(503).json({ success: false, message: "Database is not reachable right now." }); }
});
app.use(express.json({ limit: "5mb" }));

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/placement", placementRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/resume", resumeRoutes);
app.use("/api/interview", interviewRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/study-plan", studyPlanRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/goals", dashboardGoalRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/ml", mlRoutes);
app.use("/api/garden", gardenRoutes);
app.use("/api/admin/import", importRoutes);
app.use("/api/doubts", doubtRoutes);
app.use("/api/games", gameRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/platform", platformRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
// TEST ROUTE (Health Check)
app.get("/", (req, res) => {
  res.send("PrepGenius AI Server is running perfectly!");
});

// Daily job (Vercel Cron calls this; see vercel.json). Protected by CRON_SECRET.
app.get("/api/cron/revision-reminders", async (req, res) => {
  if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ success: false });
  }
  await sendRevisionReminders();
  res.json({ success: true });
});

// Local / normal server: listen on a port. On Vercel the app is exported instead.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 PrepGenius Core Engine Active!`);
    console.log(`➜ Local Server Link: http://localhost:${PORT}`);
  });
  startRevisionReminders();
}

export default app;
