import mongoose from "mongoose";

const CourseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    // slug = short web-friendly name, like "dsa" or "web-dev"
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    icon: { type: String, default: "📘" },
    color: {
      type: String,
      enum: ["yellow", "orange", "coral", "mint", "sky", "pink"],
      default: "yellow",
    },
    thumbnail: { type: String, default: "" },
    // draft courses are hidden from students
    isPublished: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // faculty who teach this course (set by the admin). They can upload content and see its students.
    faculty: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

const Course = mongoose.model("Course", CourseSchema);
export default Course;