import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import AuthLayout from './AuthLayout';
import { resetPasswordUser } from '../../services/api';
import './Auth.css';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!password || !confirmPassword) return setError('Both fields are required');
    if (password.length < 6) return setError('Password must be at least 6 characters');
    if (password !== confirmPassword) return setError('Passwords do not match');

    setError('');
    setLoading(true);
    try {
      await resetPasswordUser(token, { password });
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err.response?.data?.message || 'Reset link invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={done ? '' : 'Set a new password'}
      subtitle={done ? '' : 'Enter and confirm your new password below'}
    >
      {done ? (
        <div className="authSuccess">
          <div className="authSuccess__icon">✓</div>
          <h3 className="authSuccess__title">Password reset!</h3>
          <p className="authSuccess__text">Redirecting you to login...</p>
        </div>
      ) : (
        <form className="authForm" onSubmit={handleSubmit} noValidate>
          <div className="inputGroup">
            <input
              type="password"
              placeholder=" "
              className={`input ${error ? 'input--error' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <label className="floatingLabel">New Password</label>
          </div>

          <div className="inputGroup">
            <input
              type="password"
              placeholder=" "
              className={`input ${error ? 'input--error' : ''}`}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <label className="floatingLabel">Confirm Password</label>
            {error && <div className="inputGroup__error">{error}</div>}
          </div>

          <button type="submit" className="btnPrimary btnPrimary--full" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Reset Password'}
          </button>

          <p className="authForm__footer">
            Remembered your password? <Link to="/login">Log in</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
};

export default ResetPasswordPage;