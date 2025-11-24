'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

// Types from API documentation
export interface UserPermissions {
  canManageOperations: boolean;
  canViewOperations: boolean;
  canCheckInPax: boolean;
  canSendHeartbeat: boolean;
  canViewReports: boolean;
  canManageUsers: boolean;
}

export interface User {
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'driver' | 'guide';
  status: 'active' | 'inactive';
  permissions: UserPermissions;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
  loading: boolean;
  hasPermission: (permission: keyof UserPermissions) => boolean;
  isRole: (role: string) => boolean;
}

interface RegisterData {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  role?: 'admin' | 'driver' | 'guide';
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // API base URL - demo için localhost
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  useEffect(() => {
    const fetchUserProfile = async (authToken: string) => {
      try {
        const response = await fetch(`${API_BASE}/api/auth/me`, {
          headers: {
            'Authorization': `Bearer ${authToken}`,
          },
        });

        const data = await response.json();

        if (response.ok && data.success) {
          setUser(data.user);
        } else {
          // Token invalid, remove it
          localStorage.removeItem('auth_token');
          setToken(null);
          console.error('Profile fetch failed:', data.error);
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
        // If API is not available, use demo mode
        setUser(getDemoUser());
      } finally {
        setLoading(false);
      }
    };

    const initAuth = async () => {
      const savedToken = localStorage.getItem('auth_token');
      if (savedToken) {
        setToken(savedToken);
        await fetchUserProfile(savedToken);
      } else {
        setLoading(false);
      }
    };
    
    initAuth();
  }, [API_BASE]);

  // Demo user for development
  const getDemoUser = (): User => {
    return {
      user_id: 'demo-user-123',
      email: 'demo@karanix.com',
      first_name: 'Demo',
      last_name: 'User',
      role: 'admin',
      status: 'active',
      permissions: {
        canManageOperations: true,
        canViewOperations: true,
        canCheckInPax: true,
        canSendHeartbeat: false,
        canViewReports: true,
        canManageUsers: true,
      },
    };
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('auth_token', data.token);
        toast.success(`Welcome, ${data.user.first_name}!`);
        
        // Role-based redirect
        if (data.user.role === 'driver') {
          router.push('/operations');
        } else {
          router.push('/');
        }
      } else {
        toast.error(data.error || 'Login failed');
        throw new Error('SILENT_ERROR'); // Silent error to prevent double toast
      }
    } catch (error) {
      console.error('Login error:', error);
      
      // Demo mode - allow specific demo credentials
      if (email === 'admin@example.com' && password === 'password123') {
        const demoUser = {
          user_id: 'demo-admin-123',
          email: 'admin@example.com',
          first_name: 'Admin',
          last_name: 'User',
          role: 'admin' as const,
          status: 'active' as const,
          permissions: {
            canManageOperations: true,
            canViewOperations: true,
            canCheckInPax: true,
            canViewReports: true,
            canManageUsers: true,
            canManageVehicles: true,
            canSendHeartbeat: true
          }
        };
        const demoToken = 'demo-token-admin';
        
        setUser(demoUser);
        setToken(demoToken);
        localStorage.setItem('auth_token', demoToken);
        toast.success(`Welcome, ${demoUser.first_name}! (Demo Mode)`);
        
        router.push('/');
        return;
      }
      
      if (email === 'driver@example.com' && password === 'password123') {
        const demoUser = {
          user_id: 'demo-driver-123',
          email: 'driver@example.com',
          first_name: 'Driver',
          last_name: 'User',
          role: 'driver' as const,
          status: 'active' as const,
          permissions: {
            canManageOperations: false,
            canViewOperations: true,
            canCheckInPax: true,
            canViewReports: false,
            canManageUsers: false,
            canManageVehicles: false,
            canSendHeartbeat: true
          }
        };
        const demoToken = 'demo-token-driver';
        
        setUser(demoUser);
        setToken(demoToken);
        localStorage.setItem('auth_token', demoToken);
        toast.success(`Welcome, ${demoUser.first_name}! (Demo Mode)`);
        
        router.push('/operations');
        return;
      }
      
      // For network errors, show toast and throw silent error
      if (error instanceof Error && error.message !== 'SILENT_ERROR') {
        toast.error('Connection error. Please try again.');
      }
      throw new Error('SILENT_ERROR');
    }
  };

  const register = async (userData: RegisterData) => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Registration successful - show success toast and don't auto-login
        toast.success('Registration successful! You can now sign in.');
        return { success: true, message: 'Registration successful. Please login with your credentials.' };
      } else {
        toast.error(data.error || 'Registration failed');
        throw new Error('SILENT_ERROR'); // Silent error to prevent double toast
      }
    } catch (error) {
      console.error('Registration error:', error);
      
      // Demo mode - simulate successful registration without auto-login
      if (error instanceof Error && error.message.includes('fetch')) {
        toast.success('Demo: Registration successful! You can now sign in.');
        return { success: true, message: 'Demo: Registration successful. Please login with your credentials.' };
      }
      
      // For network errors, show toast and throw silent error
      if (error instanceof Error && error.message !== 'SILENT_ERROR') {
        toast.error('Connection error. Please try again.');
      }
      throw new Error('SILENT_ERROR');
    }
  };

  const logout = async () => {
    // Clear token immediately to prevent ProtectedRoute errors
    localStorage.removeItem('auth_token');
    setUser(null);
    setToken(null);
    
    try {
      // Call backend logout endpoint
      if (token) {
        await fetch(`${API_BASE}/api/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Show toast and redirect immediately
      toast.success('Successfully logged out');
      
      // Force navigation to signin page
      window.location.href = '/auth/signin';
    }
  };

  const hasPermission = (permission: keyof UserPermissions): boolean => {
    return user?.permissions[permission] || false;
  };

  const isRole = (role: string): boolean => {
    return user?.role === role;
  };

  const value = {
    user,
    token,
    login,
    register,
    logout,
    loading,
    hasPermission,
    isRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};