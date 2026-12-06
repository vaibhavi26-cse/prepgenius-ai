import express from "express";
import { publicAsk } from "../controllers/aiAssistantController.js";
import { getPublicStats } from "../controllers/publicController.js";

const router = express.Router();
router.get("/stats", getPublicStats);
router.post("/assistant", publicAsk);

export default router;
