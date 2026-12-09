// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLanguageStore } from '@/locales/useLanguageStore';
import { useGlobalNotifications } from './useGlobalNotifications';

const listeners = new Map<string, Set<(...args: unknown[]) => void>>();

vi.mock('@/lib/socket', () => ({
  chatSocket: {
    on: (event: string, fn: (...args: unknown[]) => void) => {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(fn);
    },
    off: (event: string, fn: (...args: unknown[]) => void) => {
      listeners.get(event)?.delete(fn);
    },
  },
}));

vi.mock('sonner', () => ({
  toast: {
    info: vi.fn(),
    dismiss: vi.fn(),
  },
}));

function trigger(event: string, payload?: unknown) {
  listeners.get(event)?.forEach((fn) => fn(payload));
}

function NotificationListener() {
  useGlobalNotifications(true);
  return null;
}

function Harness({ route }: { route: string }) {
  return (
    <MemoryRouter initialEntries={[route]}>
      <NotificationListener />
    </MemoryRouter>
  );
}

describe('useGlobalNotifications', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.clearAllMocks();
    listeners.clear();
    useLanguageStore.getState().setLanguage('en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('shows toasts for lobby invites and friend requests when outside /lobby', () => {
    act(() => root.render(<Harness route="/rules" />));

    trigger('lobby:invitation', {
      id: 'inv-1',
      lobbyId: 'lob-1',
      inviterUserId: 2,
      inviterUsername: 'alice',
      createdAt: '',
      expiresAt: '',
    });
    trigger('friend:incoming_request', { id: 9 });

    expect(toast.info).toHaveBeenCalledTimes(2);
    expect(toast.info).toHaveBeenNthCalledWith(
      1,
      'alice invites you to their group.',
      expect.objectContaining({ id: 'lobby-invite-inv-1' })
    );
    expect(toast.info).toHaveBeenNthCalledWith(
      2,
      'You received a new friend request.',
      expect.objectContaining({ id: 'friend-request-9' })
    );
  });

  it('suppresses duplicate toasts when already on /lobby', () => {
    act(() => root.render(<Harness route="/lobby" />));

    trigger('lobby:invitation', {
      id: 'inv-2',
      lobbyId: 'lob-1',
      inviterUserId: 2,
      inviterUsername: 'bob',
      createdAt: '',
      expiresAt: '',
    });
    trigger('friend:incoming_request', { id: 10 });

    expect(toast.info).not.toHaveBeenCalled();
  });
});
