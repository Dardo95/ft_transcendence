/** Route guard that redirects unauthenticated users to the login page. */

import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../../features/auth/store/useAuthStore';
import { buildLoginRedirectUrl } from '../../../features/auth/utils/redirect';
import { UI } from '@/components/layout/layoutStyles';

export function ProtectedRoute() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isAuthChecked = useAuthStore((state) => state.isAuthChecked);
  const location = useLocation();

  if (!isAuthChecked) {
    return <div className={UI.shell.bootScreen} />;
  }

  if (!isAuthenticated) {
    return <Navigate to={buildLoginRedirectUrl(location)} replace />;
  }

  return <Outlet />;
}
