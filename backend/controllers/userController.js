import { encrypt, decrypt } from "../utils/crypto.js";
import User from "../models/User.js";

// GET /api/user/me — fetch the logged-in user's full profile
export const getMe = async (req, res) => {
  try {
    // req.user is already attached by the auth middleware
    res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

// PUT /api/user/profile — update editable profile fields
export const updateProfile = async (req, res) => {
  try {
    const { name, college, branch, semester, location } = req.body;

    // semester is stored as a number, so "2nd" / "Sem 2" / 2 all become 2
    const sem = parseInt(String(semester ?? "").replace(/[^0-9]/g, ""), 10);
    const update = { name, college, branch, location, semester: Number.isFinite(sem) ? sem : null };
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      update,
      { new: true, runValidators: true }
    ).select("-password");

    res.status(200).json({
      success: true,
      message: "Profile updated successfully!",
      user: updatedUser,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

// ---------------- Private profile (owner only) ----------------
const PRIVATE = "+phoneEnc +dobEnc +photoEnc +gender +bio +linkedin +github";

// GET /api/user/private
export const getPrivateProfile = async (req, res) => {
  try {
    const u = await User.findById(req.user._id).select(PRIVATE);
    res.json({
      success: true,
      gender: u.gender || "",
      phone: decrypt(u.phoneEnc),
      dob: decrypt(u.dobEnc),
      bio: u.bio || "",
      linkedin: u.linkedin || "",
      github: u.github || "",
      photo: decrypt(u.photoEnc),
    });
  } catch (e) { res.status(500).json({ success: false, message: "Could not load your private details." }); }
};

// PUT /api/user/private   body: { gender, phone, dob, bio, linkedin, github, photo }  (photo: data URL, "" removes it, undefined keeps it)
export const savePrivateProfile = async (req, res) => {
  try {
    const { gender = "", phone = "", dob = "", bio = "", linkedin = "", github = "", photo } = req.body;
    if (!["", "Female", "Male", "Other", "Prefer not to say"].includes(gender)) return res.status(400).json({ success: false, message: "Please choose a gender from the list." });
    const cleanPhone = String(phone).replace(/[\s-]/g, "");
    if (cleanPhone && !/^\+?[0-9]{10,14}$/.test(cleanPhone)) return res.status(400).json({ success: false, message: "Enter a valid phone number (10 to 14 digits)." });
    if (dob) {
      const d = new Date(dob);
      if (Number.isNaN(d.getTime()) || d > new Date() || d < new Date("1950-01-01")) return res.status(400).json({ success: false, message: "Enter a valid date of birth." });
    }
    if (String(bio).length > 300) return res.status(400).json({ success: false, message: "Bio can be at most 300 characters." });
    const url = (v, host, label) => {
      const t = String(v).trim();
      if (!t) return "";
      if (!new RegExp(`^https://(www\\.)?${host}/`, "i").test(t)) throw new Error(`${label} link must start with https://${host.replace(/\\/g, "")}/`);
      return t.slice(0, 200);
    };
    const update = { gender, phoneEnc: encrypt(cleanPhone), dobEnc: encrypt(dob), bio: String(bio).trim(), linkedin: url(linkedin, "linkedin\\.com", "LinkedIn"), github: url(github, "github\\.com", "GitHub") };
    if (photo !== undefined) {
      if (photo === "") update.photoEnc = "";
      else if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo) || photo.length > 400000) return res.status(400).json({ success: false, message: "Photo must be a small JPG, PNG or WEBP image." });
      else update.photoEnc = encrypt(photo);
    }
    await User.findByIdAndUpdate(req.user._id, update);
    res.json({ success: true, message: "Private details saved." });
  } catch (e) {
    res.status(e.message?.includes("link must") ? 400 : 500).json({ success: false, message: e.message?.includes("link must") ? e.message : "Could not save your details." });
  }
};
