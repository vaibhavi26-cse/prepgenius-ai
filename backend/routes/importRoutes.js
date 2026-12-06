import express from "express";
import multer from "multer";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import { guardBodySubject } from "../middleware/scopeMiddleware.js";
import { parseUpload, parseText, commitImport } from "../controllers/importController.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.post("/parse", protect, adminOnly, upload.single("file"), parseUpload);
router.post("/parse-text", protect, adminOnly, parseText);
router.post("/commit", protect, adminOnly, guardBodySubject, commitImport);

export default router;