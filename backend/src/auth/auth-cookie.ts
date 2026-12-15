/** Access-token cookie name, TTL, and shared Express cookie options. */
import type { CookieOptions } from 'express';

export const ACCESS_TOKEN_COOKIE = 'access_token';

// Session lifetime: shared by the JWT expiry and the cookie maxAge.
export const ACCESS_TOKEN_TTL_SECONDS = 24 * 60 * 60;

// Single definition shared by login, register, Google and profile updates.
export function accessTokenCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
  };
}
