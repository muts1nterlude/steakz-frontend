import { Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { ReactNode } from 'react';
import type { UserRole } from '../types';
import LoadingSpinner from './LoadingSpinner';

interface Props {
  children: ReactNode;
  allowedRoles?: UserRole[];
  branchParam?: string;
}

function hasGlobalClearance(role: UserRole) {
  return role === 'ADMIN' || role === 'HQ_MANAGER';
}

export default function ProtectedRoute({ children, allowedRoles, branchParam }: Props) {
  const { user, authLoading } = useAuth();
  const params = useParams();

  if (authLoading) {
    return <LoadingSpinner label="Verifying access privileges..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.is_active) {
    return <Navigate to="/inactive" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/404" replace />;
  }

  if (branchParam && !hasGlobalClearance(user.role)) {
    const requestedBranchId = params[branchParam];
    if (!requestedBranchId || user.branchId !== requestedBranchId) {
      return <Navigate to="/404" replace />;
    }
  }

  return <>{children}</>;
}
