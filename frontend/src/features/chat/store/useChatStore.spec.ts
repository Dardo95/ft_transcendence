import { CHAT_LIMITS } from '@transcendence/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useChatStore } from './useChatStore';

const socket = vi.hoisted(() => {
  const listeners = new Map<string, Set<(payload?: unknown) => void>>();

  return {
    listeners,
    socket: {
      connected: true,
      on: (event: string, handler: (payload?: unknown) => void) => {
        const handlers = listeners.get(event) ?? new Set();
        handlers.add(handler);
        listeners.set(event, handlers);
      },
      off: (event: string, handler: (payload?: unknown) => void) => {
        listeners.get(event)?.delete(handler);
      },
      emit: vi.fn(),
    },
  };
});

vi.mock('@/lib/socket', () => ({
  chatSocket: socket.socket,
}));

function emitChatEvent(event: string, payload?: unknown) {
  for (const handler of socket.listeners.get(event) ?? []) {
    handler(payload);
  }
}

let cleanup: (() => void) | null = null;

beforeEach(() => {
  useChatStore.setState({
    messages: [],
    errorKey: null,
    errorId: 0,
  });
  socket.socket.connected = true;
  socket.socket.emit.mockClear();
  cleanup = useChatStore.getState().initChatListeners();
});

afterEach(() => {
  cleanup?.();
  cleanup = null;
  vi.clearAllMocks();
});

describe('useChatStore exception handling', () => {
  it('stores the translated error key for chat:send rate limit exceptions', () => {
    emitChatEvent('exception', {
      status: 'error',
      event: 'chat:send',
      message: 'You are sending messages too fast',
    });

    expect(useChatStore.getState().errorKey).toBe(
      'app.lobby.chatErrorRateLimit'
    );
    expect(useChatStore.getState().errorId).toBe(1);
  });

  it('stores the translated error key for invalid chat:send text', () => {
    emitChatEvent('exception', {
      status: 'error',
      event: 'chat:send',
      message: `Message must contain between 1 and ${CHAT_LIMITS.maxMessageLength} characters`,
    });

    expect(useChatStore.getState().errorKey).toBe(
      'app.lobby.chatErrorInvalidMessage'
    );
  });

  it('bumps errorId on repeated rate limit exceptions', () => {
    emitChatEvent('exception', {
      status: 'error',
      event: 'chat:send',
      message: 'You are sending messages too fast',
    });
    emitChatEvent('exception', {
      status: 'error',
      event: 'chat:send',
      message: 'You are sending messages too fast',
    });

    expect(useChatStore.getState().errorKey).toBe(
      'app.lobby.chatErrorRateLimit'
    );
    expect(useChatStore.getState().errorId).toBe(2);
  });

  it('ignores exceptions emitted for events other than chat:send', () => {
    emitChatEvent('exception', {
      status: 'error',
      event: 'lobby:invite',
      message: 'User not found',
    });

    expect(useChatStore.getState().errorKey).toBeNull();
    expect(useChatStore.getState().errorId).toBe(0);
  });

  it('unregisters the exception listener on cleanup', () => {
    cleanup?.();
    cleanup = null;

    emitChatEvent('exception', {
      status: 'error',
      event: 'chat:send',
      message: 'You are sending messages too fast',
    });

    expect(useChatStore.getState().errorKey).toBeNull();
  });
});
