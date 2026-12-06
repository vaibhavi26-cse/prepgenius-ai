import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homeFor } from '../utils/homeFor';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="skeleton" style={{ width: 220, height: 40 }} />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  // faculty and admin have their own console; the student app is for students only
  if (user.role && user.role !== 'student') return <Navigate to={homeFor(user)} replace />;

  return children;
}