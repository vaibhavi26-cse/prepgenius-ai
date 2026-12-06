import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { homeFor } from '../../utils/homeFor';
import './Auth.css';

const ROLES = [
  { key: 'student', label: '🎓 Student' },
  { key: 'faculty', label: '👩‍🏫 Faculty' },
  { key: 'admin', label: '🛡️ Admin' },
];

const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [role, setRole] = useState('student');
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const next = {};
    if (!form.email) next.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) next.email = 'Enter a valid email';
    if (!form.password) next.password = 'Password is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const u = await login({
        email: form.email,
        password: form.password,
        role,
      });
      navigate(homeFor(u));
    } catch (err) {
      const message = err.response?.data?.message || 'Invalid email or password';
      setErrors({ form: message });
    } finally {
      setLoading(false);
    }

  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue your prep journey">
      <form className="authForm" onSubmit={handleSubmit} noValidate>
        <p className="roleLabel">I am a…</p>
        <div className="roleTabs">
          {ROLES.map((r) => (
            <button
              key={r.key}
              type="button"
              className={`roleTab ${role === r.key ? 'roleTab--on' : ''}`}
              onClick={() => setRole(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="inputGroup">
          <input
            type="email"
            placeholder=" "
            className={`input ${errors.email ? 'input--error' : ''}`}
            value={form.email}
            onChange={handleChange('email')}
          />
          <label className="floatingLabel">Email</label>
          {errors.email && <div className="inputGroup__error">{errors.email}</div>}
        </div>

        <div className="inputGroup">
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder=" "
            className={`input ${errors.password ? 'input--error' : ''}`}
            value={form.password}
            onChange={handleChange('password')}
          />
          <label className="floatingLabel">Password</label>
          <button
            type="button"
            className="passwordToggle"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
          {errors.password && <div className="inputGroup__error">{errors.password}</div>}
        </div>

        <Link to="/forgot-password" className="authForm__forgotLink">
          Forgot password?
        </Link>

        {errors.form && (
          <div className="inputGroup__error" style={{ marginBottom: 'var(--space-4)' }}>
            {errors.form}
          </div>
        )}

        <button type="submit" className="btnPrimary btnPrimary--full" disabled={loading}>
          {loading ? <span className="spinner" /> : 'Log In'}
        </button>

        <p className="authForm__footer">
          Don't have an account? <Link to="/signup">Sign up</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;