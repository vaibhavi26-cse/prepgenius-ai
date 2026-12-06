import Content from "../models/Content.js";
import Course from "../models/Course.js";
import { teachingSlugs, canTeach } from "../utils/scope.js";

const deny = (res) =>
  res.status(403).json({ success: false, message: "You can only manage courses assigned to you." });

// POST bodies that carry { subject }  (create content, import commit)
export const guardBodySubject = async (req, res, next) => {
  try {
    const teach = await teachingSlugs(req.user);
    req.teach = teach;
    if (teach === null) return next();
    const subject = String(req.body.subject || "").toLowerCase();
    if (!canTeach(teach, subject)) return deny(res);
    next();
  } catch (e) {
    res.status(500).json({ success: false, message: "Permission check failed." });
  }
};

// PUT/DELETE /content/:id  - the item must belong to one of the faculty's courses
export const guardContentId = async (req, res, next) => {
  try {
    const teach = await teachingSlugs(req.user);
    req.teach = teach;
    if (teach === null) return next();
    const item = await Content.findById(req.params.id).select("subject").lean();
    if (!item) return res.status(404).json({ success: false, message: "Content not found." });
    if (!canTeach(teach, item.subject)) return deny(res);
    if (req.body?.subject && !canTeach(teach, String(req.body.subject).toLowerCase())) return deny(res);
    next();
  } catch (e) {
    res.status(500).json({ success: false, message: "Permission check failed." });
  }
};

// /courses/:id/...  - the course must be one the faculty teaches
export const guardCourseId = async (req, res, next) => {
  try {
    const teach = await teachingSlugs(req.user);
    req.teach = teach;
    if (teach === null) return next();
    const course = await Course.findById(req.params.id).select("slug").lean();
    if (!course) return res.status(404).json({ success: false, message: "Course not found." });
    if (!canTeach(teach, course.slug)) return deny(res);
    next();
  } catch (e) {
    res.status(500).json({ success: false, message: "Permission check failed." });
  }
};
