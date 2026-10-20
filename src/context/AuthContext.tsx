import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from '@/utils/storage';

import { getProfileApi, logoutApi } from '@/api/api';

type User = {
  id?: string | number;
  name?: string;
  role?: string;
  divisionId?: number | null;
  divisionName?: string;
  email?: string;
  employeeId?: string;
  [key: string]: any;
};

type AuthContextType = {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  loginSession: (sessionId: string, user: User) => Promise<void>;
  logoutSession: () => Promise<void>;
  updateUser: (updatedData: Partial<User>) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check if session exists on app mount and validate with profile endpoint
    const checkAuth = async () => {
      try {
        const [sessionId, userStr] = await Promise.all([
          SecureStore.getItemAsync('sr_finance_session_id'),
          SecureStore.getItemAsync('sr_finance_user'),
          new Promise(resolve => setTimeout(resolve, 1500)) // Splash screen delay
        ]);
        
        if (sessionId) {
          try {
            const profileRes = await getProfileApi();
            if (profileRes?.success && profileRes?.data) {
              setIsAuthenticated(true);
              setUser(profileRes.data);
              await SecureStore.setItemAsync('sr_finance_user', JSON.stringify(profileRes.data));
            } else {
              // Session not valid
              await SecureStore.deleteItemAsync('sr_finance_session_id');
              await SecureStore.deleteItemAsync('sr_finance_user');
              setIsAuthenticated(false);
              setUser(null);
            }
          } catch (profileError: any) {
            if (profileError?.response?.status === 401) {
              await SecureStore.deleteItemAsync('sr_finance_session_id');
              await SecureStore.deleteItemAsync('sr_finance_user');
              setIsAuthenticated(false);
              setUser(null);
            } else if (userStr) {
              // Network issue - keep cached session user
              setIsAuthenticated(true);
              setUser(JSON.parse(userStr));
            } else {
              setIsAuthenticated(false);
              setUser(null);
            }
          }
        } else {
          setIsAuthenticated(false);
          setUser(null);
        }
      } catch (error) {
        console.error('Failed to load session:', error);
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const loginSession = async (sessionId: string, userData: User) => {
    setIsAuthenticated(true);
    setUser(userData);
    await SecureStore.setItemAsync('sr_finance_session_id', sessionId);
    await SecureStore.setItemAsync('sr_finance_user', JSON.stringify(userData));
  };

  const logoutSession = async () => {
    try {
      await logoutApi();
    } catch (e) {
      // Ignore network errors on logout
    } finally {
      setIsAuthenticated(false);
      setUser(null);
      await SecureStore.deleteItemAsync('sr_finance_session_id');
      await SecureStore.deleteItemAsync('sr_finance_user');
    }
  };

  const updateUser = async (updatedData: Partial<User>) => {
    if (!user) return;
    const newUser = { ...user, ...updatedData };
    setUser(newUser);
    await SecureStore.setItemAsync('sr_finance_user', JSON.stringify(newUser));
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, user, loginSession, logoutSession, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
