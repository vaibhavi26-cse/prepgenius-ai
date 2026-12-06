import { alertAdmins } from "../utils/adminAlerts.js";
import { teachingSlugs } from "../utils/scope.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Content from "../models/Content.js";
import Notification from "../models/Notification.js";

const slugify = (text) =>
  text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const serverError = (res, error) =>
  res.status(500).json({ success: false, message: "Server error", error: error.message });

/* ───────────── STUDENT ───────────── */

// GET /api/courses — catalog of published courses, marked with "enrolled"
// Real numbers, counted straight from the database
const attachStats = async (courses, userId) => {
  if (!courses.length) return [];
  const slugs = courses.map((c) => c.slug);
  const ids = courses.map((c) => c._id);

  const typeAgg = await Content.aggregate([
    { $match: { subject: { $in: slugs } } },
    { $group: { _id: { subject: "$subject", type: "$type" }, n: { $sum: 1 } } },
  ]);
  const moduleAgg = await Content.aggregate([
    { $match: { subject: { $in: slugs }, type: "note", module: { $nin: [null, ""] } } },
    { $group: { _id: { subject: "$subject", module: "$module" } } },
    { $group: { _id: "$_id.subject", n: { $sum: 1 } } },
  ]);
  const studentAgg = await Enrollment.aggregate([
    { $match: { course: { $in: ids } } },
    { $group: { _id: "$course", n: { $sum: 1 } } },
  ]);
  const mine = await Enrollment.find({ user: userId, course: { $in: ids } }).select("course");
  const mineSet = new Set(mine.map((m) => m.course.toString()));

  return courses.map((c) => {
    const counts = {};
    typeAgg
      .filter((t) => t._id.subject === c.slug)
      .forEach((t) => { counts[t._id.type] = t.n; });
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const students = studentAgg.find((s) => s._id.toString() === c._id.toString())?.n || 0;
    const enrolled = mineSet.has(c._id.toString());

    return {
      ...c.toObject(),
      stats: {
        modules: moduleAgg.find((m) => m._id === c.slug)?.n || 0,
        notes: counts.note || 0,
        pdfs: counts.pdf || 0,
        resources: counts.resource || 0,
        quizzes: counts.quiz || 0,
        mcqs: counts.mcq || 0,
        interviewQuestions: counts.interviewQuestion || 0,
        tests: counts.mockTest || 0,
        videos: counts.video || 0,
        total,
      },
      contentCount: total,
      studentCount: students,
      enrolledCount: students,
      enrolled,
      isEnrolled: enrolled,
    };
  });
};

// GET /api/courses — every live course
export const getCatalog = async (req, res) => {
  try {
    const courses = await Course.find({ isPublished: true }).sort({ createdAt: 1 });
    res.json({ success: true, courses: await attachStats(courses, req.user._id) });
  } catch (error) {
    console.error("getCatalog error:", error);
    res.status(500).json({ success: false, message: "Failed to load courses." });
  }
};

// GET /api/courses/mine — only the courses this student joined
export const getMyCourses = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ user: req.user._id })
      .sort({ createdAt: 1 })
      .populate("course");
    const courses = enrollments.map((e) => e.course).filter((c) => c && c.isPublished);
    res.json({ success: true, courses: await attachStats(courses, req.user._id) });
  } catch (error) {
    console.error("getMyCourses error:", error);
    res.status(500).json({ success: false, message: "Failed to load your courses." });
  }
};

// POST /api/courses/:id/enroll — one click, free, instant
export const enrollInCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course || !course.isPublished) {
      return res.status(404).json({ success: false, message: "Course not found." });
    }
    try {
      await Enrollment.create({ user: req.user._id, course: course._id });
    } catch (err) {
      if (err.code !== 11000) throw err; // 11000 = already enrolled, that's fine
    }
    res.status(200).json({ success: true, message: `Enrolled in ${course.title}!` });
  } catch (error) {
    serverError(res, error);
  }
};

// DELETE /api/courses/:id/enroll — leave a course
export const unenrollFromCourse = async (req, res) => {
  try {
    await Enrollment.deleteOne({ user: req.user._id, course: req.params.id });
    res.status(200).json({ success: true, message: "Left the course." });
  } catch (error) {
    serverError(res, error);
  }
};

/* ───────────── ADMIN ───────────── */

// GET /api/courses/admin/all — every course with student + content counts
// GET /api/courses/admin/all — every course with student + content counts
const COURSE_TYPES = ["note","pdf","resource","quiz","mcq","interviewQuestion","mockTest","video"];
export const getAllCoursesAdmin = async (req, res) => {
  try {
    const teach = await teachingSlugs(req.user); // faculty: only their courses
    const courses = await Course.find(teach === null ? {} : { slug: { $in: teach } })
      .populate("faculty", "name email")
      .sort({ createdAt: 1 })
      .lean();

    const enrollAgg = await Enrollment.aggregate([{ $group: { _id: "$course", n: { $sum: 1 } } }]);
    const typeAgg = await Content.aggregate([
      { $match: { type: { $in: COURSE_TYPES } } },
      { $group: { _id: { subject: "$subject", type: "$type" }, n: { $sum: 1 } } },
    ]);
    const moduleAgg = await Content.aggregate([
      { $match: { type: { $in: COURSE_TYPES }, module: { $nin: [null, ""] } } },
      { $group: { _id: { subject: "$subject", module: "$module" } } },
      { $group: { _id: "$_id.subject", n: { $sum: 1 } } },
    ]);

    const enrollMap = {};
    enrollAgg.forEach((e) => (enrollMap[e._id.toString()] = e.n));

    const result = courses.map((c) => {
      const counts = {};
      typeAgg
        .filter((t) => t._id.subject === c.slug)
        .forEach((t) => { counts[t._id.type] = t.n; });
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      return {
        ...c,
        studentCount: enrollMap[c._id.toString()] || 0,
        contentCount: total,
        stats: {
          modules: moduleAgg.find((m) => m._id === c.slug)?.n || 0,
          notes: counts.note || 0,
          quizzes: counts.quiz || 0,
          mcqs: counts.mcq || 0,
          tests: counts.mockTest || 0,
          videos: counts.video || 0,
          resources: (counts.resource || 0) + (counts.pdf || 0),
          interviewQuestions: counts.interviewQuestion || 0,
        },
      };
    });
    res.status(200).json({ success: true, courses: result });
  } catch (error) {
    serverError(res, error);
  }
};
// POST /api/courses — create a course
export const createCourse = async (req, res) => {
  try {
    const { title, slug, description, icon, color, thumbnail, isPublished } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: "Course title is required." });
    }
    const finalSlug = slugify(slug || title);
    if (!finalSlug || finalSlug === "placement") {
      return res.status(400).json({ success: false, message: "Please choose a different course name." });
    }
    const exists = await Course.findOne({ slug: finalSlug });
    if (exists) {
      return res.status(400).json({ success: false, message: "A course with this name already exists." });
    }
    const course = await Course.create({
      title: title.trim(),
      slug: finalSlug,
      description,
      icon,
      color,
      thumbnail,
      isPublished: !!isPublished,
      createdBy: req.user._id,
      // a course created by faculty is automatically theirs; the admin can pick faculty
      faculty: req.user.role === "admin" ? (Array.isArray(req.body.faculty) ? req.body.faculty : []) : [req.user._id],
    });
    if (req.user.role === "faculty") {
      alertAdmins({ type: "new_content", message: `${req.user.name} created the course "${course.title}"`, link: "/admin/courses" });
    }
    res.status(201).json({ success: true, course });
  } catch (error) {
    serverError(res, error);
  }
};

// PUT /api/courses/:id — edit a course (slug is locked so content stays linked)
export const updateCourse = async (req, res) => {
  try {
    const { title, description, icon, color, thumbnail, isPublished } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: "Course not found." });

    if (title !== undefined) course.title = title;
    if (description !== undefined) course.description = description;
    if (icon !== undefined) course.icon = icon;
    if (color !== undefined) course.color = color;
    if (thumbnail !== undefined) course.thumbnail = thumbnail;
    if (isPublished !== undefined) course.isPublished = !!isPublished;
    // only the admin decides which faculty teach a course
    if (req.user.role === "admin" && Array.isArray(req.body.faculty)) course.faculty = req.body.faculty;

    await course.save();
    res.status(200).json({ success: true, course });
  } catch (error) {
    serverError(res, error);
  }
};

// DELETE /api/courses/:id — delete a course (asks for ?force=true if it has content)
export const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: "Course not found." });

    const items = await Content.find({ subject: course.slug }).select("_id");
    if (items.length > 0 && req.query.force !== "true") {
      return res.status(400).json({
        success: false,
        message: `This course has ${items.length} content items. Confirm to delete everything.`,
        contentCount: items.length,
      });
    }
    if (items.length > 0) {
      const ids = items.map((i) => i._id);
      await Notification.deleteMany({ content: { $in: ids } });
      await Content.deleteMany({ _id: { $in: ids } });
    }
    await Enrollment.deleteMany({ course: course._id });
    await course.deleteOne();
    res.status(200).json({ success: true, message: "Course deleted." });
  } catch (error) {
    serverError(res, error);
  }
};

// GET /api/courses/:id/students — who is enrolled
export const getCourseStudents = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ course: req.params.id })
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .lean();
    const students = enrollments
      .filter((e) => e.user)
      .map((e) => ({ _id: e.user._id, name: e.user.name, email: e.user.email, enrolledAt: e.createdAt }));
    res.status(200).json({ success: true, students });
  } catch (error) {
    serverError(res, error);
  }
};

// DELETE /api/courses/:id/students/:userId — admin removes a student
export const removeStudent = async (req, res) => {
  try {
    await Enrollment.deleteOne({ course: req.params.id, user: req.params.userId });
    res.status(200).json({ success: true, message: "Student removed from course." });
  } catch (error) {
    serverError(res, error);
  }
};
// POST /api/courses/visit — remember where the student last was
export const recordVisit = async (req, res) => {
  try {
    const { subject, contentId } = req.body;
    const course = await Course.findOne({ slug: subject });
    if (!course) return res.status(200).json({ success: true });

    const set = { "lastVisit.at": new Date() };
    if (contentId) set["lastVisit.content"] = contentId;

    await Enrollment.updateOne(
      { user: req.user._id, course: course._id },
      { $set: set }
    );
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};