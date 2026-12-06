import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// platform-admin pages (faculty cannot open these)
const AdminOnlyRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user || user.role !== "admin") return <Navigate to="/admin/overview" replace />;
  return children;
};

export default AdminOnlyRoute;
