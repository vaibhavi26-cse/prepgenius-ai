import express from "express";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import upload from "../middleware/upload.js";
import mediaUpload from "../middleware/mediaUpload.js";
import { uploadFile } from "../controllers/uploadController.js";
import { uploadVideo, extractNoteText } from "../controllers/mediaController.js";

const router = express.Router();

// show upload errors (wrong type / too big) as clean messages
const handle = (mw) => (req, res, next) =>
  mw(req, res, (err) =>
    err ? res.status(400).json({ success: false, message: err.message }) : next()
  );

router.post("/", protect, upload.single("file"), uploadFile);
router.post("/video", protect, adminOnly, handle(mediaUpload.single("file")), uploadVideo);
router.post("/extract", protect, adminOnly, handle(mediaUpload.single("file")), extractNoteText);

export default router;