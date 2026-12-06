import express from "express";
import protect from "../middleware/authMiddleware.js";
import { getWeakTopics, getReadiness } from "../controllers/mlController.js";

const router = express.Router();

router.get("/weak-topics", protect, getWeakTopics);
router.get("/readiness", protect, getReadiness);

export default router;