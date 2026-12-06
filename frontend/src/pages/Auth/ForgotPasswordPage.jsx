import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from './AuthLayout';
import './Auth.css';
import { forgotPasswordUser } from '../../services/api';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return setError('Email is required');
    if (!/\S+@\S+\.\S+/.test(email)) return setError('Enter a valid email');
    setError('');
    setLoading(true);
    try {
      await forgotPasswordUser({ email });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={sent ? '' : 'Forgot your password?'}
      subtitle={sent ? '' : "No worries, we'll send you reset instructions"}
    >
      {sent ? (
        <div className="authSuccess">
          <div className="authSuccess__icon">✓</div>
          <h3 className="authSuccess__title">Check your inbox</h3>
          <p className="authSuccess__text">
            We've sent a password reset link to <strong>{email}</strong>
          </p>
          <Link to="/login" className="btnGhost btnGhost--full">
            Back to login
          </Link>
        </div>
      ) : (
        <form className="authForm" onSubmit={handleSubmit} noValidate>
          <div className="inputGroup">
            <input
              type="email"
              placeholder=" "
              className={`input ${error ? 'input--error' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label className="floatingLabel">Email</label>
            {error && <div className="inputGroup__error">{error}</div>}
          </div>

          <button type="submit" className="btnPrimary btnPrimary--full" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Send Reset Link'}
          </button>

          <p className="authForm__footer">
            Remembered your password? <Link to="/login">Log in</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPasswordPage;