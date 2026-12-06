import express from "express";
import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import superAdminOnly from "../middleware/superAdminMiddleware.js";
import { guardCourseId } from "../middleware/scopeMiddleware.js";
import {
  getCatalog,
  getMyCourses,
  enrollInCourse,
  unenrollFromCourse,
  getAllCoursesAdmin,
  createCourse,
  updateCourse,
  deleteCourse,
  getCourseStudents,
  removeStudent,
    recordVisit,
} from "../controllers/courseController.js";

const router = express.Router();

// Student
router.post("/visit", protect, recordVisit);
router.get("/", protect, getCatalog);
router.get("/mine", protect, getMyCourses);
router.post("/:id/enroll", protect, enrollInCourse);
router.delete("/:id/enroll", protect, unenrollFromCourse);

// Admin only
router.get("/admin/all", protect, adminOnly, getAllCoursesAdmin);
router.post("/", protect, adminOnly, createCourse);
router.put("/:id", protect, adminOnly, guardCourseId, updateCourse);
router.delete("/:id", protect, superAdminOnly, deleteCourse);
router.get("/:id/students", protect, adminOnly, guardCourseId, getCourseStudents);
router.delete("/:id/students/:userId", protect, adminOnly, guardCourseId, removeStudent);

export default router;