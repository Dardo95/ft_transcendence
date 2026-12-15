/** Safe internal redirect URL validation and `/login?redirect=...` builder. */
import { createPath, createSearchParams, type Path } from 'react-router-dom';

export const DEFAULT_AUTH_REDIRECT = '/lobby';

// Synthetic origin used to parse and verify that redirect targets stay internal.
const DUMMY_ORIGIN = 'https://app.local';

function hasControlOrBackslash(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

/** Validates an internal post-login redirect path, rejecting external URLs and auth-loop routes. */
export function sanitizeRedirectTarget(
  rawTarget: string | null | undefined,
  fallback: string = DEFAULT_AUTH_REDIRECT
): string {
  if (!rawTarget || hasControlOrBackslash(rawTarget)) {
    return fallback;
  }

  if (!rawTarget.startsWith('/') || rawTarget.startsWith('//')) {
    return fallback;
  }

  try {
    const parsed = new URL(rawTarget, DUMMY_ORIGIN);

    if (parsed.origin !== DUMMY_ORIGIN) {
      return fallback;
    }

    if (
      parsed.pathname === '/' ||
      parsed.pathname === '/login' ||
      parsed.pathname.startsWith('/login/')
    ) {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/** Builds a `/login?redirect=...` URL for returning to a protected route after sign-in. */
export function buildLoginRedirectUrl(location: Partial<Path>): string {
  const safeTarget = sanitizeRedirectTarget(createPath(location), '');

  if (!safeTarget) {
    return '/login';
  }

  return `/login?${createSearchParams({ redirect: safeTarget }).toString()}`;
}
