import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import sendEmail from "../utils/sendEmail.js";
import { effectiveRole } from "../utils/roles.js";
import { alertAdmins } from "../utils/adminAlerts.js";

console.log("📋 User schema fields:", Object.keys(User.schema.paths));

export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const wantsFaculty = req.body.role === "faculty"; // admin accounts are never created from signup

    // 1. Check if all fields are provided
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Please fill all fields." });
    }

    // 2. Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(400)
        .json({ success: false, message: "Email already registered." });
    }

    // 3. Hash the password before saving
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 4. Create new user
    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      ...(wantsFaculty
        ? { role: "faculty", isAdmin: true, approved: false, department: req.body.department || "" }
        : {}),
    });

    await newUser.save();

    // tell the admin: faculty wants access (mail + bell) / a new student joined (bell)
    if (wantsFaculty) {
      alertAdmins({
        type: "access_request",
        message: `Faculty access requested by ${name} (${email})${req.body.department ? ` – ${req.body.department}` : ""}. Approve or reject.`,
        email: true,
        subject: "New faculty access request",
      });
    } else {
      alertAdmins({ type: "new_student", message: `New student joined: ${name} (${email})` });
    }

    res.status(201).json({
      success: true,
      pendingApproval: wantsFaculty,
      message: wantsFaculty
        ? "Faculty account created. You can log in once the platform admin approves it."
        : "Account created successfully!",
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password, role: requestedRole } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password.",
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid email or password." });
    }

    const role = effectiveRole(user);
    if (user.active === false) {
      return res.status(403).json({ success: false, message: "This account has been deactivated. Contact the admin." });
    }
    if (role === "faculty" && user.approved === false) {
      // they tried to log in before approval: remind the admin (once a day)
      alertAdmins({
        type: "access_request",
        message: `${user.name} (${user.email}) tried to log in as faculty and is waiting for your approval.`,
        email: true,
        subject: "Faculty is waiting for approval",
        dedupeHours: 24,
      });
      return res.status(403).json({ success: false, message: "Your faculty account is waiting for admin approval." });
    }
    // the login screen asks "I am a Student / Faculty / Admin" - it must match the account
    if (requestedRole && requestedRole !== role) {
      return res.status(403).json({
        success: false,
        message: `This is a ${role} account. Please choose "${role[0].toUpperCase() + role.slice(1)}" on the login screen.`,
      });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.status(200).json({
      success: true,
      message: "Login successful!",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role,
        isAdmin: !!user.isAdmin,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Please provide your email." });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "No account found with this email." });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const expiryTime = Date.now() + 60 * 60 * 1000; // expires in 1 hour

    await User.findByIdAndUpdate(user._id, {
      resetPasswordToken: resetToken,
      resetPasswordExpire: expiryTime,
    });
    // Reset link
    const resetLink = `${process.env.FRONTEND_URL || "http://localhost:5173"}/reset-password/${resetToken}`;

    // Send email
    await sendEmail({
      to: user.email,
      subject: "PrepGenius AI — Password Reset Request",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #8B5CF6;">PrepGenius AI</h2>
          <p>Hi <strong>${user.name}</strong>,</p>
          <p>We received a request to reset your password.</p>
          <p>Click the button below to reset it. This link expires in <strong>1 hour</strong>.</p>
          <a href="${resetLink}"
            style="display: inline-block; background: linear-gradient(135deg, #8B5CF6, #3B82F6);
            color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;
            font-weight: bold; margin: 16px 0;">
            Reset Password
          </a>
          <p style="color: #999; font-size: 12px;">If you didn't request this, ignore this email.</p>
        </div>
      `,
    });

    res.status(200).json({
      success: true,
      message: "Password reset link sent to your email.",
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password) {
      return res
        .status(400)
        .json({ success: false, message: "Please provide a new password." });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Password must be at least 6 characters.",
        });
    }

    // Find user with valid, non-expired token
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or expired reset link." });
    }

    // Prevent reusing the same password
    const isSamePassword = await bcrypt.compare(password, user.password);
    if (isSamePassword) {
      return res
        .status(400)
        .json({
          success: false,
          message: "New password cannot be the same as your old password.",
        });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    // Clear reset token
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Password reset successful! You can now log in.",
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};
