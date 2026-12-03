import { useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { sanitizeRedirectTarget } from '../utils/redirect';

/**
 * Returns the validated post-authentication destination from `?redirect=`,
 * falling back to `/lobby`. Shared by `PublicOnlyRoute` and auth forms so
 * both always resolve the exact same target.
 */
export function useAuthRedirectTarget(): string {
  const [searchParams] = useSearchParams();
  return sanitizeRedirectTarget(searchParams.get('redirect'));
}

/**
 * Returns a callback that replaces the current history entry with the
 * validated post-authentication destination.
 */
export function useAuthRedirect(): () => void {
  const navigate = useNavigate();
  const target = useAuthRedirectTarget();

  return useCallback(() => {
    navigate(target, { replace: true });
  }, [navigate, target]);
}
