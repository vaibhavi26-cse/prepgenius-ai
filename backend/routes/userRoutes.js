import express from "express";
import { getMe, updateProfile, getPrivateProfile, savePrivateProfile } from "../controllers/userController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);
router.get("/private", protect, getPrivateProfile);
router.put("/private", protect, savePrivateProfile);

export default router;