'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, } from 'react';
import toast from 'react-hot-toast';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: string;
  allowedRoles?: string[];
  redirectTo?: string;
}

export default function ProtectedRoute({ 
  children, 
  requiredPermission, 
  allowedRoles = [], 
  redirectTo = '/auth/signin' 
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      // Not authenticated
      if (!user) {
        toast.error('Please sign in to access this page');
        router.push(redirectTo);
        return;
      }

      // Check role permissions
      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        toast.error('You do not have permission to access this page');
        router.push('/');
        return;
      }

      // Check specific permissions
      if (requiredPermission && !user.permissions[requiredPermission as keyof typeof user.permissions]) {
        toast.error('You do not have permission to access this page');
        router.push('/');
        return;
      }
    }
  }, [user, loading, router, requiredPermission, allowedRoles, redirectTo]);

  // Show loading while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <div className="text-lg text-gray-600">Loading...</div>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return null;
  }

  // Check permissions
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return null;
  }

  if (requiredPermission && !user.permissions[requiredPermission as keyof typeof user.permissions]) {
    return null;
  }

  return <>{children}</>;
}