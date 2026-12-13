// @vitest-environment happy-dom

import {
  DEFAULT_GAME_SETTINGS,
  PLAYER_LIMITS,
  type GameSettings,
} from '@transcendence/shared';

import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LobbyPage } from './LobbyPage';
import { useLobbyStore } from '@/features/lobby/store/useLobbyStore';

const socket = vi.hoisted(() => {
  const gameListeners = new Map<string, Set<(payload?: unknown) => void>>();
  const chatListeners = new Map<string, Set<(payload?: unknown) => void>>();

  const register = (
    listeners: Map<string, Set<(payload?: unknown) => void>>,
    event: string,
    handler: (payload?: unknown) => void
  ) => {
    const handlers = listeners.get(event) ?? new Set();
    handlers.add(handler);
    listeners.set(event, handlers);
  };

  const unregister = (
    listeners: Map<string, Set<(payload?: unknown) => void>>,
    event: string,
    handler: (payload?: unknown) => void
  ) => {
    listeners.get(event)?.delete(handler);
  };

  return {
    gameListeners,
    chatListeners,
    gameSocket: {
      connected: true,
      on: (event: string, handler: (payload?: unknown) => void) =>
        register(gameListeners, event, handler),
      off: (event: string, handler: (payload?: unknown) => void) =>
        unregister(gameListeners, event, handler),
      emit: vi.fn(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    },
    chatSocket: {
      connected: false,
      on: (event: string, handler: (payload?: unknown) => void) =>
        register(chatListeners, event, handler),
      off: (event: string, handler: (payload?: unknown) => void) =>
        unregister(chatListeners, event, handler),
      emit: vi.fn(),
    },
  };
});

vi.mock('@/lib/socket', () => ({
  gameSocket: socket.gameSocket,
  chatSocket: socket.chatSocket,
}));

vi.mock('@/features/lobby/activeMatch', () => ({
  fetchActiveGameId: vi.fn(async () => null),
}));

vi.mock('@/features/friends/store/useFriendsStore', () => ({
  useFriendsStore: (
    selector?: (state: {
      initListeners: () => () => void;
      incomingFriendRequests: unknown[];
      acceptFriendRequest: () => Promise<void>;
      rejectFriendRequest: () => Promise<void>;
    }) => unknown
  ) => {
    const state = {
      initListeners: () => () => undefined,
      incomingFriendRequests: [],
      acceptFriendRequest: async () => undefined,
      rejectFriendRequest: async () => undefined,
    };
    return selector ? selector(state) : state;
  },
}));

vi.mock('@/features/friends/components/FriendListCard', () => ({
  FriendList: () => null,
}));

vi.mock('@/features/chat/components/GlobalChat', () => ({
  GlobalChat: () => null,
}));

vi.mock('@/locales/useLanguage', () => ({
  useLanguage: () => ({ t: () => '' }),
}));

vi.mock('@/features/lobby/components/LobbyWorkspace', () => ({
  LobbyWorkspace: (props: {
    disabled?: boolean;
    children?: ReactNode;
    settings: GameSettings;
    onModeChange: (mode: 'practice' | 'private' | 'public') => void;
    onStart: (payload: {
      mode: 'practice';
      mapId: 'map1';
      settings: GameSettings;
    }) => void;
  }) => (
    <>
      {props.children}
      <button
        type="button"
        data-testid="select-practice"
        onClick={() => props.onModeChange('practice')}
      >
        Practice
      </button>
      <button
        type="button"
        data-testid="start-practice"
        disabled={props.disabled}
        onClick={() =>
          props.onStart({
            mode: 'practice',
            mapId: 'map1',
            settings: props.settings,
          })
        }
      >
        Start practice
      </button>
    </>
  ),
}));

const mountedRoots: Array<{
  root: ReturnType<typeof createRoot>;
  container: HTMLDivElement;
}> = [];

function renderLobby() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });

  act(() => {
    root.render(
      <MemoryRouter initialEntries={['/lobby']}>
        <LobbyPage />
      </MemoryRouter>
    );
  });

  return container;
}

function emitGameEvent(event: string, payload?: unknown) {
  act(() => {
    for (const handler of socket.gameListeners.get(event) ?? []) {
      handler(payload);
    }
  });
}

function emitChatEvent(event: string, payload?: unknown) {
  act(() => {
    for (const handler of socket.chatListeners.get(event) ?? []) {
      handler(payload);
    }
  });
}

beforeEach(() => {
  useLobbyStore.setState({
    lobby: null,
    lobbyInvitations: [],
    error: null,
    notice: null,
    noticeData: null,
  });
  socket.gameSocket.connected = true;
  socket.gameSocket.emit.mockClear();
});

afterEach(() => {
  for (const { root, container } of mountedRoots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }

  vi.clearAllMocks();
});

describe('LobbyPage connecting-to-match transition', () => {
  it('starts configurable modes with the Classic settings preset', () => {
    const container = renderLobby();

    const selectPractice = container.querySelector<HTMLButtonElement>(
      '[data-testid="select-practice"]'
    );
    const start = container.querySelector<HTMLButtonElement>(
      '[data-testid="start-practice"]'
    );

    act(() => selectPractice?.click());
    act(() => start?.click());

    expect(socket.gameSocket.emit).toHaveBeenCalledWith(
      'game:matchmaking',
      expect.objectContaining({
        mode: 'PRACTICE',
        settings: DEFAULT_GAME_SETTINGS,
      })
    );
  });

  it('shows the connecting state after launching a match', () => {
    const container = renderLobby();

    const start = container.querySelector<HTMLButtonElement>(
      '[data-testid="start-practice"]'
    );

    expect(start).not.toBeNull();

    act(() => start?.click());

    expect(container.textContent).toContain('Connecting to match...');
    expect(start?.disabled).toBe(true);
    expect(socket.gameSocket.emit).toHaveBeenCalledWith(
      'game:matchmaking',
      expect.objectContaining({ mode: 'PRACTICE' })
    );

    // Duplicate clicks must not trigger another request.
    act(() => start?.click());
    expect(socket.gameSocket.emit).toHaveBeenCalledTimes(1);
  });

  it('resets the connecting state when a socket exception arrives', () => {
    const container = renderLobby();

    const start = container.querySelector<HTMLButtonElement>(
      '[data-testid="start-practice"]'
    );

    act(() => start?.click());
    expect(container.textContent).toContain('Connecting to match...');

    emitGameEvent('exception', {
      message: `Private matches require between ${PLAYER_LIMITS.minPlayersPerMatch} and ${PLAYER_LIMITS.maxPlayersPerMatch} players`,
    });

    expect(container.textContent).not.toContain('Connecting to match...');
    expect(start?.disabled).toBe(false);
  });

  it('resets the connecting state and shows an error when the game socket disconnects', () => {
    const container = renderLobby();

    const start = container.querySelector<HTMLButtonElement>(
      '[data-testid="start-practice"]'
    );

    act(() => start?.click());
    expect(container.textContent).toContain('Connecting to match...');

    emitGameEvent('disconnect');

    expect(container.textContent).not.toContain('Connecting to match...');
    expect(start?.disabled).toBe(false);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'You are not connected to the server.'
    );
  });

  it('switches to connecting when the server creates the match', () => {
    const container = renderLobby();

    emitGameEvent('game:matchmakingStatus', {
      status: 'CREATED',
      gameId: 'game-42',
      mode: 'PUBLIC',
    });

    expect(container.textContent).toContain('Connecting to match...');
    expect(container.textContent).not.toContain(
      'You already have a match in progress'
    );
  });

  it('keeps the lobby controls when a recoverable lobby error arrives', () => {
    const container = renderLobby();

    emitChatEvent('lobby:error', { message: 'Lobby is full' });

    const alert = container.querySelector('[role="alert"]');

    expect(alert?.textContent).toContain('Lobby is full');
    expect(
      container.querySelector('[data-testid="start-practice"]')
    ).not.toBeNull();
  });
});

describe('LobbyPage game socket status label', () => {
  afterEach(() => {
    // Restore the plain `connected` flag replaced by the race test.
    Object.defineProperty(socket.gameSocket, 'connected', {
      configurable: true,
      writable: true,
      value: true,
    });
  });

  it('shows ONLINE when the socket connected before the lobby listened', () => {
    // First read (initial state) sees it offline; it connects before the
    // effect subscribes, so the 'connect' event is never received.
    let reads = 0;
    Object.defineProperty(socket.gameSocket, 'connected', {
      configurable: true,
      get: () => reads++ > 0,
    });

    const container = renderLobby();

    expect(container.textContent).toContain('SOCKET ONLINE');
  });

  it('shows OFFLINE after the game socket disconnects', () => {
    const container = renderLobby();
    expect(container.textContent).toContain('SOCKET ONLINE');

    socket.gameSocket.connected = false;
    emitGameEvent('disconnect');

    expect(container.textContent).toContain('SOCKET OFFLINE');
  });
});
