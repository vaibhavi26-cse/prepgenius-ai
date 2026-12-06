import mongoose from "mongoose";
const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    resetPasswordToken: {
      type: String,
      default: null,
    },
    resetPasswordExpire: {
      type: Date,
      default: null,
    },
    college: {
      type: String,
      default: "",
    },
    branch: {
      type: String,
      default: "",
    },
    semester: {
      type: Number,
      default: null,
    },
    location: {
      type: String,
      default: "",
    },
    rank: {
      type: Number,
      default: null,
    },
    points: {
      type: Number,
      default: 0,
    },
    isAdmin: {
      type: Boolean,
      default: false, // true for BOTH faculty and admin (they can use the faculty console)
    },
    role: {
      type: String,
      enum: ["student", "faculty", "admin"],
      default: "student",
    },
    approved: {
      type: Boolean,
      default: true, // faculty accounts start as false until the platform admin approves
    },
    active: {
      type: Boolean,
      default: true, // admin can deactivate an account
    },
    department: {
      type: String,
      default: "",
    },
    // ---- private profile: never loaded by normal queries (select:false), so no admin/faculty screen can show them ----
    isDemo: { type: Boolean, default: false }, // sample account made by scripts/seedDemoAccounts.js
    phoneEnc: { type: String, default: "", select: false }, // AES-256-GCM encrypted
    dobEnc: { type: String, default: "", select: false }, // AES-256-GCM encrypted
    photoEnc: { type: String, default: "", select: false }, // AES-256-GCM encrypted (small JPEG as text)
    gender: { type: String, enum: ["", "Female", "Male", "Other", "Prefer not to say"], default: "", select: false },
    bio: { type: String, default: "", select: false },
    linkedin: { type: String, default: "", select: false },
    github: { type: String, default: "", select: false },
  },
  { timestamps: true },
);
const User = mongoose.model("User", UserSchema);
export default User;