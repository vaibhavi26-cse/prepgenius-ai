import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  getGarden,
  getPractice,
  waterPlant,
  getPlantHelp,
  getFlashcards,
  reviewPlant,
  getSummary,
} from "../controllers/gardenController.js";

const router = express.Router();

router.get("/", protect, getGarden);
router.get("/practice", protect, getPractice);
router.get("/flashcards", protect, getFlashcards);
router.get("/summary", protect, getSummary);
router.get("/:id/help", protect, getPlantHelp);
router.post("/:id/water", protect, waterPlant);
router.post("/:id/review", protect, reviewPlant);

export default router;