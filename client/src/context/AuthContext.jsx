import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

const API = 'http://localhost:5001/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userInfo = localStorage.getItem('userInfo');
    if (userInfo) {
      setUser(JSON.parse(userInfo));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const config = { headers: { 'Content-Type': 'application/json' } };
    const { data } = await axios.post(`${API}/auth/login`, { email, password }, config);
    setUser(data);
    localStorage.setItem('userInfo', JSON.stringify(data));
  };

  /**
   * Register a new user.
   * For students, pass the full profileData object.
   * For proctors, just name/email/password/role.
   */
  const register = async (payload) => {
    const config = { headers: { 'Content-Type': 'application/json' } };
    const { data } = await axios.post(`${API}/auth/register`, payload, config);
    setUser(data);
    localStorage.setItem('userInfo', JSON.stringify(data));
  };

  const refreshUser = async () => {
    if (!user?.token) return;
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.get(`${API}/users/profile`, config);
      // We merge the token back because the profile endpoint might not return it
      const updatedUser = { ...data, token: user.token };
      setUser(updatedUser);
      localStorage.setItem('userInfo', JSON.stringify(updatedUser));
    } catch (err) {
      console.error('Failed to refresh user:', err);
    }
  };

  const logout = () => {
    localStorage.removeItem('userInfo');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, refreshUser, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
