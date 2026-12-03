import { describe, expect, it } from 'vitest';
import {
  buildLoginRedirectUrl,
  DEFAULT_AUTH_REDIRECT,
  sanitizeRedirectTarget,
} from './redirect';

describe('sanitizeRedirectTarget', () => {
  it('keeps valid internal routes with query params and hash', () => {
    expect(sanitizeRedirectTarget('/profile')).toBe('/profile');
    expect(sanitizeRedirectTarget('/profile/alice')).toBe('/profile/alice');
    expect(sanitizeRedirectTarget('/game/match-42?mode=spectator#board')).toBe(
      '/game/match-42?mode=spectator#board'
    );
  });

  it('falls back to /lobby for empty or missing targets', () => {
    expect(sanitizeRedirectTarget(null)).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectTarget(undefined)).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectTarget('')).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it('rejects external URLs, protocol-relative URLs, backslashes, and control chars', () => {
    expect(sanitizeRedirectTarget('https://evil.com/phish')).toBe(
      DEFAULT_AUTH_REDIRECT
    );
    expect(sanitizeRedirectTarget('http://evil.com')).toBe(
      DEFAULT_AUTH_REDIRECT
    );
    expect(sanitizeRedirectTarget('//evil.com/profile')).toBe(
      DEFAULT_AUTH_REDIRECT
    );
    expect(sanitizeRedirectTarget('///evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectTarget('/\\evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectTarget('javascript:alert(1)')).toBe(
      DEFAULT_AUTH_REDIRECT
    );
    expect(sanitizeRedirectTarget('profile')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectTarget('/profile\r\nSet-Cookie: a=b')).toBe(
      DEFAULT_AUTH_REDIRECT
    );
    expect(sanitizeRedirectTarget('/\t/evil.com')).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it('prevents redirect loops back to / or /login (including dot-segment traversal)', () => {
    expect(sanitizeRedirectTarget('/')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectTarget('/?foo=bar')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectTarget('/login')).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeRedirectTarget('/login?redirect=%2Fprofile')).toBe(
      DEFAULT_AUTH_REDIRECT
    );
    expect(sanitizeRedirectTarget('/login/callback')).toBe(
      DEFAULT_AUTH_REDIRECT
    );
    expect(sanitizeRedirectTarget('/profile/../login')).toBe(
      DEFAULT_AUTH_REDIRECT
    );
    expect(sanitizeRedirectTarget('/profile/..')).toBe(DEFAULT_AUTH_REDIRECT);
  });
});

describe('buildLoginRedirectUrl', () => {
  it('encodes pathname, search, and hash into ?redirect=', () => {
    expect(
      buildLoginRedirectUrl({
        pathname: '/profile/alice',
        search: '',
        hash: '',
      })
    ).toBe('/login?redirect=%2Fprofile%2Falice');
    expect(
      buildLoginRedirectUrl({
        pathname: '/game/match-42',
        search: '?mode=spectator',
        hash: '#hud',
      })
    ).toBe('/login?redirect=%2Fgame%2Fmatch-42%3Fmode%3Dspectator%23hud');
  });

  it('returns plain /login when the location is / or /login', () => {
    expect(buildLoginRedirectUrl({ pathname: '/' })).toBe('/login');
    expect(buildLoginRedirectUrl({ pathname: '/login' })).toBe('/login');
  });
});
