import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Content from "../models/Content.js";

// Placement Hub content is open to every logged-in student
const OPEN_SUBJECTS = ["placement"];

const checkAccess = async (req, res, next, subject) => {
  try {
    // admins can open everything
    if (req.user?.isAdmin || OPEN_SUBJECTS.includes(subject)) return next();

    const course = await Course.findOne({ slug: subject });
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found." });
    }
    const enrolled = await Enrollment.exists({ user: req.user._id, course: course._id });
    if (!enrolled) {
      return res.status(403).json({
        success: false,
        notEnrolled: true,
        message: "Please enroll in this course to access its content.",
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// for URLs like /api/content/:subject
export const requireEnrollment = (req, res, next) =>
  checkAccess(req, res, next, req.params.subject);

// for URLs like /api/content/:contentId/submit (looks up the content's course first)
export const requireEnrollmentForContent = async (req, res, next) => {
  try {
    const content = await Content.findById(req.params.contentId).select("subject");
    if (!content) {
      return res.status(404).json({ success: false, message: "Content not found." });
    }
    return checkAccess(req, res, next, content.subject);
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};