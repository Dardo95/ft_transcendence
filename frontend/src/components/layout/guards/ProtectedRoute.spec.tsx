// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserPrivate } from '@transcendence/shared';

import { ProtectedRoute } from './ProtectedRoute';
import { PublicOnlyRoute } from './PublicOnlyRoute';
import { LandingPage } from '@/pages/LandingPage';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { Header } from '@/components/layout/private/Header';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import {
  fetchSession,
  loginUser,
  logoutUser,
  registerUser,
} from '@/features/auth/service/authService';

vi.mock('@/features/auth/service/authService', () => ({
  loginUser: vi.fn(),
  registerUser: vi.fn(),
  logoutUser: vi.fn(),
  fetchSession: vi.fn(),
}));

const MOCK_USER: UserPrivate = {
  id: 1,
  username: 'oliver',
  email: 'oliver@example.com',
  avatarUrl: null,
  xp: 0,
  isOnline: true,
  oauthProvider: null,
  hasPassword: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const mountedRoots: Array<{
  root: ReturnType<typeof createRoot>;
  container: HTMLDivElement;
}> = [];

function LocationProbe() {
  const location = useLocation();
  return (
    <span data-testid="location">
      {`${location.pathname}${location.search}${location.hash}`}
    </span>
  );
}

function renderAuthRouter(initialPath: string, withHeader = false) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });

  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LandingPage />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route
              path="/lobby"
              element={
                <div>
                  {withHeader && <Header onOpenDrawer={() => undefined} />}
                  <span data-testid="page">lobby</span>
                </div>
              }
            />
            <Route
              path="/profile"
              element={
                <div>
                  {withHeader && <Header onOpenDrawer={() => undefined} />}
                  <span data-testid="page">profile</span>
                </div>
              }
            />
            <Route
              path="/profile/:username"
              element={<span data-testid="page">public-profile</span>}
            />
            <Route
              path="/game/:id?"
              element={<span data-testid="page">game</span>}
            />
          </Route>
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    );
  });

  return container;
}

function currentUrl(container: HTMLDivElement) {
  return container.querySelector('[data-testid="location"]')?.textContent;
}

function setInputValue(input: HTMLInputElement, value: string) {
  const descriptor = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value'
  );
  descriptor?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({
    user: null,
    isAuthenticated: false,
    isAuthChecked: true,
    error: null,
    authErrorKey: null,
  });
});

afterEach(() => {
  for (const { root, container } of mountedRoots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }
});

describe('ProtectedRoute and ?redirect= auth flow', () => {
  it('renders the boot screen while auth check is still pending', () => {
    useAuthStore.setState({ isAuthChecked: false, isAuthenticated: false });

    const container = renderAuthRouter('/profile/alice');

    expect(currentUrl(container)).toBe('/profile/alice');
    expect(container.querySelector('[data-testid="page"]')).toBeNull();
  });

  it('redirects unauthenticated users to /login?redirect= preserving path and query string', () => {
    const container = renderAuthRouter('/game/match-42?mode=spectator');

    expect(currentUrl(container)).toBe(
      '/login?redirect=%2Fgame%2Fmatch-42%3Fmode%3Dspectator'
    );
  });

  it('returns to the originally requested protected route after login', async () => {
    vi.mocked(loginUser).mockResolvedValueOnce(undefined);
    vi.mocked(fetchSession).mockResolvedValueOnce(MOCK_USER);

    const container = renderAuthRouter('/profile/alice');
    expect(currentUrl(container)).toBe('/login?redirect=%2Fprofile%2Falice');

    const emailInput =
      container.querySelector<HTMLInputElement>('#login-email');
    const passwordInput =
      container.querySelector<HTMLInputElement>('#login-password');
    const form = container.querySelector('form');

    expect(emailInput).not.toBeNull();
    expect(passwordInput).not.toBeNull();
    expect(form).not.toBeNull();

    act(() => {
      setInputValue(emailInput!, 'oliver@example.com');
      setInputValue(passwordInput!, 'Password123');
    });

    await act(async () => {
      form!.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true })
      );
      await Promise.resolve();
    });
    await flush();

    expect(currentUrl(container)).toBe('/profile/alice');
    expect(container.querySelector('[data-testid="page"]')?.textContent).toBe(
      'public-profile'
    );
  });

  it('preserves query params on the target route after login', async () => {
    vi.mocked(loginUser).mockResolvedValueOnce(undefined);
    vi.mocked(fetchSession).mockResolvedValueOnce(MOCK_USER);

    const container = renderAuthRouter('/game/match-42?mode=spectator');

    act(() => {
      setInputValue(
        container.querySelector<HTMLInputElement>('#login-email')!,
        'oliver@example.com'
      );
      setInputValue(
        container.querySelector<HTMLInputElement>('#login-password')!,
        'Password123'
      );
    });

    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true })
        );
      await Promise.resolve();
    });
    await flush();

    expect(currentUrl(container)).toBe('/game/match-42?mode=spectator');
    expect(container.querySelector('[data-testid="page"]')?.textContent).toBe(
      'game'
    );
  });

  it('returns to the originally requested protected route after registration', async () => {
    vi.mocked(registerUser).mockResolvedValueOnce(undefined);
    vi.mocked(loginUser).mockResolvedValueOnce(undefined);
    vi.mocked(fetchSession).mockResolvedValueOnce(MOCK_USER);

    const container = renderAuthRouter('/profile');
    expect(currentUrl(container)).toBe('/login?redirect=%2Fprofile');

    const tabs = Array.from(container.querySelectorAll('button'));
    const registerTab = tabs.find(
      (btn) =>
        btn.textContent?.includes('Create account') ||
        btn.textContent?.includes('Crear cuenta')
    );
    expect(registerTab).toBeDefined();

    act(() => {
      registerTab!.click();
    });

    act(() => {
      setInputValue(
        container.querySelector<HTMLInputElement>('#register-username')!,
        'oliver'
      );
      setInputValue(
        container.querySelector<HTMLInputElement>('#register-email')!,
        'oliver@example.com'
      );
      setInputValue(
        container.querySelector<HTMLInputElement>('#register-password')!,
        'Password123'
      );
      setInputValue(
        container.querySelector<HTMLInputElement>(
          '#register-confirm-password'
        )!,
        'Password123'
      );
    });

    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true })
        );
      await Promise.resolve();
    });
    await flush();

    expect(currentUrl(container)).toBe('/profile');
    expect(container.querySelector('[data-testid="page"]')?.textContent).toBe(
      'profile'
    );
  });

  it('falls back to /lobby when logging in without ?redirect= or with an unsafe redirect', async () => {
    vi.mocked(loginUser).mockResolvedValueOnce(undefined);
    vi.mocked(fetchSession).mockResolvedValueOnce(MOCK_USER);

    const container = renderAuthRouter(
      '/login?redirect=https%3A%2F%2Fevil.com'
    );

    act(() => {
      setInputValue(
        container.querySelector<HTMLInputElement>('#login-email')!,
        'oliver@example.com'
      );
      setInputValue(
        container.querySelector<HTMLInputElement>('#login-password')!,
        'Password123'
      );
    });

    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true })
        );
      await Promise.resolve();
    });
    await flush();

    expect(currentUrl(container)).toBe('/lobby');
  });

  it('redirects an already-authenticated user on /login?redirect= to the safe target', () => {
    useAuthStore.setState({
      user: MOCK_USER,
      isAuthenticated: true,
      isAuthChecked: true,
    });

    const container = renderAuthRouter('/login?redirect=%2Fprofile%2Falice');

    expect(currentUrl(container)).toBe('/profile/alice');
  });

  it('lands cleanly on /login without ?redirect= after explicit logout from a protected route', async () => {
    let resolveLogout!: () => void;
    vi.mocked(logoutUser).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveLogout = resolve;
        })
    );
    useAuthStore.setState({
      user: MOCK_USER,
      isAuthenticated: true,
      isAuthChecked: true,
    });

    const container = renderAuthRouter('/profile', true);
    expect(currentUrl(container)).toBe('/profile');

    const profileTrigger = container
      .querySelector('button img[alt="oliver"]')
      ?.closest('button');
    expect(profileTrigger).not.toBeNull();

    act(() => {
      profileTrigger!.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
        })
      );
    });

    const logoutItem = Array.from(
      document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')
    ).find(
      (item) =>
        item.textContent?.includes('Logout') ||
        item.textContent?.includes('Cerrar sesión')
    );
    expect(logoutItem).toBeDefined();

    act(() => {
      logoutItem!.click();
    });

    await act(async () => {
      resolveLogout();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    await flush();

    expect(currentUrl(container)).toBe('/login');
  });

  it('redirects via useAuthRedirect even when LoginForm is mounted outside PublicOnlyRoute', async () => {
    vi.mocked(loginUser).mockResolvedValueOnce(undefined);
    vi.mocked(fetchSession).mockResolvedValueOnce(MOCK_USER);

    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    mountedRoots.push({ root, container });

    act(() => {
      root.render(
        <MemoryRouter initialEntries={['/login?redirect=%2Fprofile%2Falice']}>
          <Routes>
            <Route path="/login" element={<LoginForm />} />
            <Route
              path="/profile/:username"
              element={<span data-testid="page">public-profile</span>}
            />
          </Routes>
          <LocationProbe />
        </MemoryRouter>
      );
    });

    act(() => {
      setInputValue(
        container.querySelector<HTMLInputElement>('#login-email')!,
        'oliver@example.com'
      );
      setInputValue(
        container.querySelector<HTMLInputElement>('#login-password')!,
        'Password123'
      );
    });

    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true })
        );
      await Promise.resolve();
    });
    await flush();

    expect(currentUrl(container)).toBe('/profile/alice');
    expect(container.querySelector('[data-testid="page"]')?.textContent).toBe(
      'public-profile'
    );
  });
});
