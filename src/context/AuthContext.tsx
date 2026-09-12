import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from '@/utils/storage';

type User = {
  id?: string;
  name?: string;
  role?: string;
  [key: string]: any;
};

type AuthContextType = {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  loginSession: (sessionId: string, user: User) => Promise<void>;
  logoutSession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check if session exists on app mount
    const checkAuth = async () => {
      try {
        const [sessionId, userStr] = await Promise.all([
          SecureStore.getItemAsync('sr_finance_session_id'),
          SecureStore.getItemAsync('sr_finance_user'),
          new Promise(resolve => setTimeout(resolve, 2000)) // Minimum 2 second delay for splash screen
        ]);
        
        if (sessionId) {
          setIsAuthenticated(true);
          if (userStr) {
            setUser(JSON.parse(userStr));
          }
        }
      } catch (error) {
        console.error('Failed to load session:', error);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const loginSession = async (sessionId: string, userData: User) => {
    setIsAuthenticated(true);
    setUser(userData);
    // Note: SecureStore items are already set inside api.ts during loginApi,
    // but doing it here again is fine or we can just rely on api.ts doing it.
    await SecureStore.setItemAsync('sr_finance_session_id', sessionId);
    await SecureStore.setItemAsync('sr_finance_user', JSON.stringify(userData));
  };

  const logoutSession = async () => {
    setIsAuthenticated(false);
    setUser(null);
    await SecureStore.deleteItemAsync('sr_finance_session_id');
    await SecureStore.deleteItemAsync('sr_finance_user');
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, user, loginSession, logoutSession }}>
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
