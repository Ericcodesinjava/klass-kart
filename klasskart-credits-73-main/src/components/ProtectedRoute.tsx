import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

type Props = {
  children: React.ReactElement;
  allowedRoles?: string[]; // if provided, only users with these roles can access
};

const ProtectedRoute: React.FC<Props> = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  // While we hydrate auth from localStorage, avoid rendering a redirect to prevent flicker
  if (loading) return null;

  if (!user) {
    // not authenticated
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const role = user.role || 'USER';
    if (!allowedRoles.includes(role)) {
      // If admin trying to access user-only, redirect admin to admin area
      if (role === 'ADMIN') return <Navigate to="/admin" replace />;
      // otherwise send to homepage
      return <Navigate to="/" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
