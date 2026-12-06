import express from "express";
import {
  getContentBySubject,
  submitQuizAttempt,
  submitMockTestAttempt,
  createContent,
  updateContent,
  deleteContent,
  getAllContentAdmin,
  getSubjectsSummary,
} from "../controllers/contentController.js";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import { guardBodySubject, guardContentId } from "../middleware/scopeMiddleware.js";
import {
  requireEnrollment,
  requireEnrollmentForContent,
} from "../middleware/enrollmentMiddleware.js";

const router = express.Router();

// Student-facing routes
router.get("/summary", protect, getSubjectsSummary);
router.get("/:subject", protect, requireEnrollment, getContentBySubject);
router.post(
  "/:contentId/submit",
  protect,
  requireEnrollmentForContent,
  submitQuizAttempt,
);
router.post(
  "/:contentId/submit-mocktest",
  protect,
  requireEnrollmentForContent,
  submitMockTestAttempt,
);

// Admin-only routes
router.get("/admin/all", protect, adminOnly, getAllContentAdmin);
router.post("/", protect, adminOnly, guardBodySubject, createContent);
router.put("/:id", protect, adminOnly, guardContentId, updateContent);
router.delete("/:id", protect, adminOnly, guardContentId, deleteContent);

export default router;
