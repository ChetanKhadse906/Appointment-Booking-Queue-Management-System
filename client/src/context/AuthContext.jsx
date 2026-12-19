import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { getSocket, disconnectSocket } from '../services/socket';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('careflow_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  // Verify session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await api.get('/auth/me');
        if (res.data.success) {
          setUser(res.data.user);
          localStorage.setItem('careflow_user', JSON.stringify(res.data.user));
          getSocket();
        }
      } catch (err) {
        setUser(null);
        localStorage.removeItem('careflow_user');
        localStorage.removeItem('careflow_token');
        disconnectSocket();
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        const { user: loggedInUser, token } = res.data;
        setUser(loggedInUser);
        localStorage.setItem('careflow_user', JSON.stringify(loggedInUser));
        if (token) {
          localStorage.setItem('careflow_token', token);
        }
        toast.success(`Welcome back, ${loggedInUser.name}!`);
        getSocket();
        return { success: true, user: loggedInUser };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Please verify credentials.';
      toast.error(msg);
      return { success: false, message: msg };
    }
  };

  const register = async (userData) => {
    try {
      const res = await api.post('/auth/register', userData);
      if (res.data.success) {
        const { user: registeredUser, token } = res.data;
        setUser(registeredUser);
        localStorage.setItem('careflow_user', JSON.stringify(registeredUser));
        if (token) {
          localStorage.setItem('careflow_token', token);
        }
        toast.success('Registration successful! Welcome to CareFlow AI.');
        getSocket();
        return { success: true, user: registeredUser };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed.';
      toast.error(msg);
      return { success: false, message: msg };
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignore network errors on logout
    } finally {
      setUser(null);
      localStorage.removeItem('careflow_user');
      localStorage.removeItem('careflow_token');
      disconnectSocket();
      toast.success('Logged out successfully.');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
