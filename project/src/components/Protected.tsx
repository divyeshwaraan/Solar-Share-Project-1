import { type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useStore, useApartmentData } from '@/lib/store';
import type { Role } from '@/lib/types';

interface ProtectedProps {
  children: ReactNode;
  roles?: Role[];
  requireApartment?: boolean;
}

export default function Protected({ children, roles, requireApartment = true }: ProtectedProps) {
  const { user } = useStore();
  const { apartment } = useApartmentData();
  const location = useLocation();

  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (roles && !roles.includes(user.role))
    return <Navigate to={user.role === 'admin' ? '/admin' : '/resident'} replace />;
  if (requireApartment && !apartment)
    return <Navigate to={user.role === 'admin' ? '/apartment/new' : '/join'} replace />;

  return <>{children}</>;
}
