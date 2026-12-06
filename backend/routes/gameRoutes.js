import express from "express";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/superAdminMiddleware.js";
import {
  submitAttempt,
  getInsights,
  getConfig,
  getQuestions,
  adminListQuestions,
  adminCreateQuestion,
  adminUpdateQuestion,
  adminDeleteQuestion,
  adminBulkImport,
  adminUpdateSetting,
} from "../controllers/gameController.js";

const router = express.Router();
router.use(protect);

// students
router.post("/attempts", submitAttempt);
router.get("/insights", getInsights);
router.get("/config", getConfig);
router.get("/questions", getQuestions);

// platform admin only
router.get("/admin/questions", adminOnly, adminListQuestions);
router.post("/admin/questions", adminOnly, adminCreateQuestion);
router.post("/admin/questions/bulk", adminOnly, adminBulkImport);
router.put("/admin/questions/:id", adminOnly, adminUpdateQuestion);
router.delete("/admin/questions/:id", adminOnly, adminDeleteQuestion);
router.put("/admin/settings/:game", adminOnly, adminUpdateSetting);

export default router;
