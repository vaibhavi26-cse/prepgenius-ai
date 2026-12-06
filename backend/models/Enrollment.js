import mongoose from "mongoose";

const EnrollmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    // where the student last was inside this course (for the Resume card)
    lastVisit: {
      content: { type: mongoose.Schema.Types.ObjectId, ref: "Content", default: null },
      at: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

// a student can enroll in a course only once
EnrollmentSchema.index({ user: 1, course: 1 }, { unique: true });

const Enrollment = mongoose.model("Enrollment", EnrollmentSchema);
export default Enrollment;