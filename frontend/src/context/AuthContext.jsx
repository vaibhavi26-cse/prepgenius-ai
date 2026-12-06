import { createContext, useContext, useState, useEffect } from 'react';
import { loginUser, signupUser, getMe } from '../services/api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'prepgenius_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await getMe();
        setUser(res.data.user);
      } catch (err) {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async ({ email, password, role }) => {
    const res = await loginUser({ email, password, role });
    localStorage.setItem(TOKEN_KEY, res.data.token);
    const meRes = await getMe();
    setUser(meRes.data.user);
    return meRes.data.user;
  };

  const signup = async ({ name, email, password }) => {
    await signupUser({ name, email, password });
    // Signup doesn't return a token in your current backend, so log in right after
    return login({ email, password });
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}