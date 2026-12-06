import Course from "../models/Course.js";
import { effectiveRole } from "./roles.js";

// Which course slugs can this staff member work with?
//   admin   -> null  (means "everything")
//   faculty -> only the courses the admin assigned to them (or they created)
export const teachingSlugs = async (user) => {
  if (effectiveRole(user) === "admin") return null;
  const courses = await Course.find({ faculty: user._id }).select("slug").lean();
  return courses.map((c) => c.slug);
};

export const canTeach = (teach, subject) => teach === null || teach.includes(subject);

// the faculty who teach this course (used for doubt notifications; admin is not notified about doubts)
export const staffFor = async (subject) => {
  const course = await Course.findOne({ slug: subject }).select("faculty").lean();
  return course?.faculty || [];
};
