import React from 'react';
import { Navigate } from 'react-router-dom';
import { isAuthenticated } from '@/lib/auth';

/**
 * AdminRoute - protects admin-only pages on the client-side using localStorage.role.
 * If the current user is not an ADMIN, redirect them to the app root (/).
 */
const AdminRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  // ensure the user is authenticated first
  if (!isAuthenticated()) return <Navigate to="/login" replace />;

  try {
    const role = String(localStorage.getItem('role') || 'USER');
    if (role !== 'ADMIN') {
      return <Navigate to="/" replace />;
    }
  } catch (e) {
    return <Navigate to="/" replace />;
  }
  return children;
};

export default AdminRoute;
