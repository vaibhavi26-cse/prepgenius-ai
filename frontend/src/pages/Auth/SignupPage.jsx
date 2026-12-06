import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import AuthLayout from "./AuthLayout";
import "./Auth.css";
import { signupUser } from '../../services/api';

const getStrength = (password) => {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score; // 0–4
};

const SignupPage = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [role, setRole] = useState("student");
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);

  const strength = getStrength(form.password);

  const handleChange = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const next = {};
    if (!form.name) next.name = "Name is required";
    if (!form.email) next.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.email))
      next.email = "Enter a valid email";
    if (!form.password) next.password = "Password is required";
    else if (form.password.length < 8) next.password = "At least 8 characters";
    if (form.confirmPassword !== form.password)
      next.confirmPassword = "Passwords do not match";
    if (!agreed) next.terms = "You must accept the terms";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await signupUser({
        name: form.name,
        email: form.email,
        password: form.password,
        role,
      });

      if (res.data.success) {
        if (res.data.pendingApproval) {
          setNotice(res.data.message);
        } else {
          navigate("/login");
        }
      }
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Something went wrong. Please try again.";
      setErrors((prev) => ({ ...prev, email: message }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start your placement prep journey today"
    >
      <form className="authForm" onSubmit={handleSubmit} noValidate>
        <p className="roleLabel">Sign up as…</p>
        <div className="roleTabs">
          <button type="button" className={`roleTab ${role === "student" ? "roleTab--on" : ""}`} onClick={() => setRole("student")}>
            🎓 Student
          </button>
          <button type="button" className={`roleTab ${role === "faculty" ? "roleTab--on" : ""}`} onClick={() => setRole("faculty")}>
            👩‍🏫 Faculty
          </button>
        </div>
        {role === "faculty" && (
          <p className="roleHint">Faculty accounts are reviewed and approved by the platform admin before first login.</p>
        )}
        {notice && <div className="roleNotice">{notice} <Link to="/login">Go to login</Link></div>}
        <div className="inputGroup">
          <input
            type="text"
            placeholder=" "
            className={`input ${errors.name ? "input--error" : ""}`}
            value={form.name}
            onChange={handleChange("name")}
          />
          <label className="floatingLabel">Full Name</label>
          {errors.name && (
            <div className="inputGroup__error">{errors.name}</div>
          )}
        </div>

        <div className="inputGroup">
          <input
            type="email"
            placeholder=" "
            className={`input ${errors.email ? "input--error" : ""}`}
            value={form.email}
            onChange={handleChange("email")}
          />
          <label className="floatingLabel">Email</label>
          {errors.email && (
            <div className="inputGroup__error">{errors.email}</div>
          )}
        </div>

        <div className="inputGroup">
          <input
            type={showPassword ? "text" : "password"}
            placeholder=" "
            className={`input ${errors.password ? "input--error" : ""}`}
            value={form.password}
            onChange={handleChange("password")}
          />
          <label className="floatingLabel">Password</label>
          <button
            type="button"
            className="passwordToggle"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {form.password && (
          <div className="strengthMeter">
            {[1, 2, 3, 4].map((seg) => (
              <div
                key={seg}
                className={`strengthMeter__segment ${
                  seg <= strength
                    ? `strengthMeter__segment--filled-${strength}`
                    : ""
                }`}
              />
            ))}
          </div>
        )}
        {errors.password && (
          <div
            className="inputGroup__error"
            style={{ marginTop: "-10px", marginBottom: "var(--space-4)" }}
          >
            {errors.password}
          </div>
        )}

        <div className="inputGroup">
          <input
            type={showPassword ? "text" : "password"}
            placeholder=" "
            className={`input ${errors.confirmPassword ? "input--error" : ""}`}
            value={form.confirmPassword}
            onChange={handleChange("confirmPassword")}
          />
          <label className="floatingLabel">Confirm Password</label>
          {errors.confirmPassword && (
            <div className="inputGroup__error">{errors.confirmPassword}</div>
          )}
        </div>

        <label className="authCheckboxRow">
          <input
            type="checkbox"
            className="authCheckbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <span>
            I agree to the <a href="/terms">Terms of Service</a> and{" "}
            <a href="/privacy">Privacy Policy</a>
          </span>
        </label>
        {errors.terms && (
          <div
            className="inputGroup__error"
            style={{ marginTop: "-12px", marginBottom: "var(--space-4)" }}
          >
            {errors.terms}
          </div>
        )}

        <button
          type="submit"
          className="btnPrimary btnPrimary--full"
          disabled={loading}
        >
          {loading ? <span className="spinner" /> : "Create Account"}
        </button>

        <p className="authForm__footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default SignupPage;
