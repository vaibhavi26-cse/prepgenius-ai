import express from "express";
import protect from "../middleware/authMiddleware.js";
import { createDoubt, listDoubts, getDoubt, addMessage, setStatus, assignMentor, mentorSuggestions } from "../controllers/doubtController.js";

const router = express.Router();
router.use(protect);

router.get("/", listDoubts);
router.post("/", createDoubt);
router.get("/:id", getDoubt);
router.post("/:id/messages", addMessage);
router.patch("/:id/status", setStatus);
router.get("/:id/mentor-suggestions", mentorSuggestions);
router.patch("/:id/mentor", assignMentor);

export default router;
