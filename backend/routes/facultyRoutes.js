import express from "express";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import superAdminOnly from "../middleware/superAdminMiddleware.js";
import { getOverview, listStudents, getStudent, nudgeStudent, getMlInfo, getDemographics } from "../controllers/facultyController.js";

const router = express.Router();
router.use(protect, adminOnly);
router.get("/overview", getOverview);
router.get("/ml-info", superAdminOnly, getMlInfo); // model details: platform admin only
router.get("/demographics", getDemographics);
router.get("/students", listStudents);
router.get("/students/:id", getStudent);
router.post("/students/:id/nudge", nudgeStudent);

export default router;
