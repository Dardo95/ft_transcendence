/** Hooks for resolving and navigating to validated post-authentication redirect targets. */
import { useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { sanitizeRedirectTarget } from '../utils/redirect';

/** Returns the validated `?redirect=` target, defaulting to `/lobby`. */
export function useAuthRedirectTarget(): string {
  const [searchParams] = useSearchParams();
  return sanitizeRedirectTarget(searchParams.get('redirect'));
}

/** Returns a callback that replaces history with the post-auth redirect target. */
export function useAuthRedirect(): () => void {
  const navigate = useNavigate();
  const target = useAuthRedirectTarget();

  return useCallback(() => {
    navigate(target, { replace: true });
  }, [navigate, target]);
}
