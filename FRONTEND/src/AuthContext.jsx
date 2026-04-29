
import React, { createContext, useContext, useState, useEffect } from 'react';
const BASE_URL = 'http://localhost:8000/api';
const AuthContext = createContext();
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check localStorage for saved session
    const savedUser = localStorage.getItem('mediscan_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      // Note the path: /auth/login-json
      const response = await fetch(`${BASE_URL}/auth/login-json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) throw new Error('Login failed');
      const data = await response.json();
      
      localStorage.setItem('token', data.access_token);
      const userObj = { email, ...data.user };
      setUser(userObj);
      localStorage.setItem('mediscan_user', JSON.stringify(userObj));
      return true;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const signup = async (name, email, password) => {
    try {
      // Note the path: /auth/register
      const response = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name, 
          email, 
          password,
          role: "user" // This matches your backend requirement
        })
      });

      if (!response.ok) throw new Error('Signup failed');
      return await login(email, password);
    } catch (error) {
      console.error('Signup error:', error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('mediscan_user');
    localStorage.removeItem('token'); // Add this line!
    window.location.href = '/auth'; // This forces the page to refresh to the login screen
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
