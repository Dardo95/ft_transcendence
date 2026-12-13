// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserPrivate } from '@transcendence/shared';

const { chatHandlers, gameHandlers, mockChatSocket, mockGameSocket } =
  vi.hoisted(() => {
    const makeMockSocket = () => {
      const handlers = new Map<string, Array<(...args: unknown[]) => void>>();
      const socket = {
        connected: false,
        on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
          const list = handlers.get(event) ?? [];
          list.push(cb);
          handlers.set(event, list);
          return socket;
        }),
        off: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
          const list = handlers.get(event) ?? [];
          handlers.set(
            event,
            list.filter((fn) => fn !== cb)
          );
          return socket;
        }),
        emit: vi.fn(),
        connect: vi.fn(() => {
          socket.connected = true;
          return socket;
        }),
        disconnect: vi.fn(() => {
          socket.connected = false;
          return socket;
        }),
      };
      return { handlers, socket };
    };

    const chat = makeMockSocket();
    const game = makeMockSocket();

    return {
      chatHandlers: chat.handlers,
      gameHandlers: game.handlers,
      mockChatSocket: chat.socket,
      mockGameSocket: game.socket,
    };
  });

const { toastErrorMock } = vi.hoisted(() => ({
  toastErrorMock: vi.fn(),
}));

vi.mock('@/lib/socket', () => ({
  chatSocket: mockChatSocket,
  gameSocket: mockGameSocket,
}));

vi.mock('sonner', () => ({
  toast: {
    error: toastErrorMock,
    success: vi.fn(),
  },
}));

import { ApiError, apiFetch } from '@/lib/api';
import { ProtectedRoute } from '@/components/layout/guards/ProtectedRoute';
import { PublicOnlyRoute } from '@/components/layout/guards/PublicOnlyRoute';
import { useAuthStore } from './useAuthStore';
import { useChatStore } from '@/features/chat/store/useChatStore';
import { useLobbyStore } from '@/features/lobby/store/useLobbyStore';
import { useFriendsStore } from '@/features/friends/store/useFriendsStore';
import { useMatchGuardStore } from '@/features/game/store/useMatchGuardStore';
import { useSocketStore } from '@/stores/useSocketStore';
import { useLanguageStore } from '@/locales/useLanguageStore';
import { translations } from '@/locales/translations';

const MOCK_USER: UserPrivate = {
  id: 1,
  username: 'oliver',
  email: 'oliver@example.com',
  avatarUrl: null,
  xp: 120,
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

function renderProtectedRouter(initialPath: string) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });

  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<span data-testid="login" />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<span data-testid="profile" />} />
            <Route path="/lobby" element={<span data-testid="lobby" />} />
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

function emitSocketEvent(
  handlers: Map<string, Array<(...args: unknown[]) => void>>,
  event: string,
  ...args: unknown[]
) {
  for (const fn of handlers.get(event) ?? []) {
    fn(...args);
  }
}

function seedAuthenticatedSession() {
  useAuthStore.setState({
    user: MOCK_USER,
    isAuthenticated: true,
    isAuthChecked: true,
    error: null,
    authErrorKey: null,
  });
  useFriendsStore.setState({
    friends: [
      {
        id: 2,
        username: 'alice',
        xp: 10,
        isOnline: true,
        avatarUrl: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    incomingFriendRequests: [
      {
        id: 99,
        from: {
          id: 3,
          username: 'bob',
          xp: 5,
          isOnline: false,
          avatarUrl: null,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        createdAt: '2026-01-02T00:00:00.000Z',
      },
    ],
    blockedUsers: [],
    error: 'staleError',
    blockedError: 'staleBlockedError',
  });
  useChatStore.setState({
    messages: [
      {
        id: 'msg-1',
        sender: 'alice',
        text: 'hello',
        timestamp: '2026-01-01T00:00:00.000Z',
      },
    ],
    errorKey: 'app.lobby.chatErrorRateLimit',
  });
  useLobbyStore.setState({
    lobby: {
      id: 'lobby-1',
      hostUserId: 1,
      members: [],
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    lobbyInvitations: [],
    error: 'staleLobbyError',
    notice: 'noticeLobbyCreated',
    noticeData: null,
  });
  useMatchGuardStore.getState().arm(vi.fn());
  mockChatSocket.connected = true;
  mockGameSocket.connected = true;
  useSocketStore.setState({ isConnected: true, sessionReplaced: true });
}

function expectAllStoresClean() {
  const auth = useAuthStore.getState();
  expect(auth.user).toBeNull();
  expect(auth.isAuthenticated).toBe(false);
  expect(auth.authErrorKey).toBeNull();
  expect(auth.error).toBeNull();

  const friends = useFriendsStore.getState();
  expect(friends.friends).toEqual([]);
  expect(friends.incomingFriendRequests).toEqual([]);
  expect(friends.blockedUsers).toEqual([]);
  expect(friends.error).toBeNull();
  expect(friends.blockedError).toBeNull();

  const chat = useChatStore.getState();
  expect(chat.messages).toEqual([]);
  expect(chat.errorKey).toBeNull();

  const lobby = useLobbyStore.getState();
  expect(lobby.lobby).toBeNull();
  expect(lobby.lobbyInvitations).toEqual([]);
  expect(lobby.error).toBeNull();
  expect(lobby.notice).toBeNull();

  expect(useMatchGuardStore.getState().armed).toBe(false);
  expect(useSocketStore.getState().isConnected).toBe(false);
  expect(useSocketStore.getState().sessionReplaced).toBe(false);
  expect(mockChatSocket.disconnect).toHaveBeenCalled();
  expect(mockGameSocket.disconnect).toHaveBeenCalled();
}

function mock401Response(message = 'Unauthorized') {
  return new Response(JSON.stringify({ message }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  useLanguageStore.setState({ language: 'en' });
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
  vi.unstubAllGlobals();
});

describe('AUTH-F-07 session expiration', () => {
  it('clears all stores, shows a translated toast, and redirects via ProtectedRoute on HTTP 401', async () => {
    seedAuthenticatedSession();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(mock401Response('Unauthorized'))
    );

    const container = renderProtectedRouter('/profile');
    expect(currentUrl(container)).toBe('/profile');

    await act(async () => {
      await expect(apiFetch('/users/me/friends')).rejects.toThrow(ApiError);
    });

    expectAllStoresClean();
    expect(currentUrl(container)).toBe('/login?redirect=%2Fprofile');
    expect(toastErrorMock).toHaveBeenCalledTimes(1);
    expect(toastErrorMock).toHaveBeenCalledWith(
      translations.en.auth.errors.sessionExpired,
      { id: 'session-expired' }
    );
  });

  it('deduplicates concurrent HTTP 401 responses and avoids stale friends errors', async () => {
    seedAuthenticatedSession();
    useLanguageStore.setState({ language: 'es' });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => Promise.resolve(mock401Response()))
    );

    const container = renderProtectedRouter('/lobby');

    await act(async () => {
      await useFriendsStore.getState().loadFriendsData();
    });

    expectAllStoresClean();
    expect(currentUrl(container)).toBe('/login?redirect=%2Flobby');
    expect(toastErrorMock).toHaveBeenCalledTimes(1);
    expect(toastErrorMock).toHaveBeenCalledWith(
      translations.es.auth.errors.sessionExpired,
      { id: 'session-expired' }
    );
  });

  it('does not trigger session expiration on /auth/login or /auth/logout 401s', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(mock401Response('Invalid credentials'))
        .mockResolvedValueOnce(mock401Response('Unauthorized'))
    );

    // 401 on login keeps auth flow local and does not emit session-expired toast.
    await expect(
      apiFetch('/auth/login', { method: 'POST' })
    ).rejects.toMatchObject({ status: 401 });
    expect(toastErrorMock).not.toHaveBeenCalled();

    // 401 on explicit logout still cleans all stores without a session-expired toast.
    seedAuthenticatedSession();
    await act(async () => {
      await useAuthStore.getState().logout();
    });

    expectAllStoresClean();
    expect(toastErrorMock).not.toHaveBeenCalled();
  });

  it('expires the session when chatSocket or gameSocket emits connect_error Unauthorized', () => {
    seedAuthenticatedSession();
    const container = renderProtectedRouter('/profile');

    act(() => {
      emitSocketEvent(chatHandlers, 'connect_error', new Error('Unauthorized'));
      emitSocketEvent(gameHandlers, 'connect_error', new Error('Unauthorized'));
    });

    expectAllStoresClean();
    expect(currentUrl(container)).toBe('/login?redirect=%2Fprofile');
    expect(toastErrorMock).toHaveBeenCalledTimes(1);
  });

  it('ignores non-auth WebSocket connect_error events (e.g. transient transport errors)', () => {
    seedAuthenticatedSession();
    const container = renderProtectedRouter('/profile');

    act(() => {
      emitSocketEvent(
        chatHandlers,
        'connect_error',
        new Error('xhr poll error')
      );
      emitSocketEvent(
        gameHandlers,
        'connect_error',
        new Error('websocket error')
      );
    });

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(currentUrl(container)).toBe('/profile');
    expect(toastErrorMock).not.toHaveBeenCalled();
  });
});
