import { createPath, createSearchParams, type Path } from 'react-router-dom';

export const DEFAULT_AUTH_REDIRECT = '/lobby';

// Used as the base for parsing redirect targets to ensure they are internal and safe.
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

/**
 * Validates and normalizes an internal post-login redirect target.
 * Rejects external URLs, protocol-relative paths, backslash/control-character
 * tricks, and auth-loop routes (`/` or `/login`), falling back safely.
 */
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

    // Returns the normalized path, including search and hash, without the origin.
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Builds the `/login?redirect=...` URL for a protected location so the user
 * returns to the requested route after signing in.
 */
export function buildLoginRedirectUrl(location: Partial<Path>): string {
  const safeTarget = sanitizeRedirectTarget(createPath(location), '');

  if (!safeTarget) {
    return '/login';
  }

  return `/login?${createSearchParams({ redirect: safeTarget }).toString()}`;
}
