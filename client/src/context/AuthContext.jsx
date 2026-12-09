import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(() => {
    const saved = localStorage.getItem('signoff_user_id');
    return saved ? Number(saved) : 1;
  });
  const [loadingUsers, setLoadingUsers] = useState(true);

  const loadUsers = useCallback(async () => {
    try {
      const list = await apiRequest('/users');
      setUsers(list);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const switchUser = (userId) => {
    const id = Number(userId);
    setCurrentUserId(id);
    localStorage.setItem('signoff_user_id', String(id));
  };

  const currentUser = users.find((u) => u.UserId === currentUserId) || users[0] || null;

  return (
    <AuthContext.Provider value={{ users, currentUser, currentUserId, switchUser, loadUsers, loadingUsers }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
