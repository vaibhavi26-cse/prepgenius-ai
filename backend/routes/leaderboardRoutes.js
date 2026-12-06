import express from "express";
import protect from "../middleware/authMiddleware.js";
import { getBoard, getMySummary } from "../controllers/leaderboardController.js";

const router = express.Router();
router.get("/summary", protect, getMySummary);
router.get("/course/:slug", protect, (req, res) => getBoard({ ...req, params: { board: "course", slug: req.params.slug }, user: req.user }, res));
router.get("/:board", protect, getBoard);
export default router;
