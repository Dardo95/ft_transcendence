/** Layout wrapper that switches between the authenticated and public shells. */

import { useAuthStore } from '../../features/auth/store/useAuthStore';
import { AppLayout } from './private/AppLayout';
import { AppLayoutPublic } from './public/AppLayoutPublic';

export function DynamicLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (isAuthenticated) {
    return <AppLayout />;
  }

  return <AppLayoutPublic />;
}
