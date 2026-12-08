import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

function readStoredAuth() {
  try {
    const token = localStorage.getItem('medislot_token');
    const rawUser = localStorage.getItem('medislot_user');
    const user = rawUser ? JSON.parse(rawUser) : null;
    if (token && user) {
      return { user, token, role: user.role };
    }
  } catch {
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_user');
  }
  return { user: null, token: null, role: null };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  const login = (userData, authToken) => {
    localStorage.setItem('medislot_token', authToken);
    localStorage.setItem('medislot_user', JSON.stringify(userData));
    setAuth({
      user: userData,
      token: authToken,
      role: userData?.role || null,
    });
  };

  const logout = () => {
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_user');
    setAuth({ user: null, token: null, role: null });
  };

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
