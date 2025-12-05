import React from 'react';
import { Navigate } from 'react-router-dom';
import { isAuthenticated } from '@/lib/auth';

/**
 * UserRoute - protects user-only pages. If the user is ADMIN, redirect them to the admin area.
 */
const UserRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  // if not authenticated, send to login
  if (!isAuthenticated()) return <Navigate to="/login" replace />;

  try {
    const role = String(localStorage.getItem('role') || 'USER');
    if (role === 'ADMIN') {
      // Admins should not visit user-only pages — send them to admin dashboard
      return <Navigate to="/admin/teachers" replace />;
    }
  } catch (e) {
    // fall back to allow render
  }
  return children;
};

export default UserRoute;
