import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '@/mock/types';
import { mockApi } from '@/mock/api';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in (mock)
    const storedAuth = localStorage.getItem('dsa2offer-auth');
    if (storedAuth) {
      mockApi.getCurrentUser().then(user => {
        setUser(user);
        setIsLoading(false);
      });
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    const user = await mockApi.login(email, password);
    if (user) {
      setUser(user);
      localStorage.setItem('dsa2offer-auth', 'true');
      setIsLoading(false);
      return true;
    }
    setIsLoading(false);
    return false;
  };

  const signup = async (email: string, username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    const user = await mockApi.signup(email, username, password);
    if (user) {
      setUser(user);
      localStorage.setItem('dsa2offer-auth', 'true');
      setIsLoading(false);
      return true;
    }
    setIsLoading(false);
    return false;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('dsa2offer-auth');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
      }}
    >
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
