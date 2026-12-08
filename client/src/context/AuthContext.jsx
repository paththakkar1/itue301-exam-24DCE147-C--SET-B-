import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getToken, setToken as storeToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setTokenState] = useState(() => getToken());
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    apiFetch('/auth/me')
      .then(({ data }) => {
        setUser(data.user);
        setDoctorProfile(data.doctorProfile || null);
      })
      .catch(() => {
        storeToken(null);
        setTokenState(null);
        setUser(null);
        setDoctorProfile(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  async function login(email, password) {
    const { data } = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    storeToken(data.token);
    setTokenState(data.token);
    setUser(data.user);
    setDoctorProfile(data.doctorProfile || null);
    return data.user;
  }

  async function register(payload) {
    const { data } = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    storeToken(data.token);
    setTokenState(data.token);
    setUser(data.user);
    setDoctorProfile(data.doctorProfile || null);
    return data.user;
  }

  function logout() {
    storeToken(null);
    setTokenState(null);
    setUser(null);
    setDoctorProfile(null);
  }

  const role = user?.role || null;

  return (
    <AuthContext.Provider
      value={{ user, token, role, doctorProfile, loading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
