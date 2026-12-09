// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserPublic } from '@transcendence/shared';

const socket = vi.hoisted(() => {
  const listeners = new Map<string, Set<(payload?: unknown) => void>>();

  return {
    listeners,
    emit(event: string, payload?: unknown) {
      listeners.get(event)?.forEach((handler) => handler(payload));
    },
    chatSocket: {
      on: (event: string, handler: (payload?: unknown) => void) => {
        const set = listeners.get(event) ?? new Set();
        set.add(handler);
        listeners.set(event, set);
      },
      off: (event: string, handler: (payload?: unknown) => void) => {
        listeners.get(event)?.delete(handler);
      },
    },
  };
});

vi.mock('@/lib/socket', () => ({ chatSocket: socket.chatSocket }));
vi.mock('../../../locales/useLanguage', () => ({
  useLanguage: () => ({ t: () => '' }),
}));
// The stats block fetches from the API; it has its own tests.
vi.mock('@/features/stats/components/PlayerStatsSummary', () => ({
  PlayerStatsSummary: () => null,
}));

import { useFriendsStore } from '../../friends/store/useFriendsStore';
import { ProfilePagePublic } from './ProfilePagePublic';

const ALICE: UserPublic = {
  id: 7,
  username: 'alice',
  avatarUrl: null,
  xp: 350,
  isOnline: false,
  createdAt: '2026-01-10T00:00:00.000Z',
};

describe('ProfilePagePublic live presence', () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    socket.listeners.clear();
    useFriendsStore.setState({
      friends: [],
      blockedUsers: [],
      loadFriendsData: vi.fn(async () => undefined),
    });
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('updates presence live across Offline, Online, and In game via friend:status and store', () => {
    act(() =>
      root.render(
        <MemoryRouter>
          <ProfilePagePublic user={ALICE} />
        </MemoryRouter>
      )
    );
    expect(container.textContent).toContain('Offline');

    act(() => socket.emit('friend:status', { userId: 7, isOnline: true }));
    expect(container.textContent).toContain('Online');

    act(() =>
      useFriendsStore.setState({
        friends: [{ ...ALICE, isOnline: true, status: 'in_game' }],
      })
    );
    expect(container.textContent).toContain('In game');
    expect(container.textContent).toContain('Friends');
    expect(container.textContent).toContain('Delete friend');

    act(() => socket.emit('friend:status', { userId: 7, isOnline: false }));
    expect(container.textContent).toContain('Offline');
  });

  it('calls deleteFriend after confirming Delete friend dialog', async () => {
    const deleteFriend = vi.fn(async () => undefined);
    useFriendsStore.setState({
      friends: [{ ...ALICE, isOnline: true, status: 'online' }],
      deleteFriend,
    });

    act(() =>
      root.render(
        <MemoryRouter>
          <ProfilePagePublic user={ALICE} />
        </MemoryRouter>
      )
    );

    const deleteButton = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Delete friend')
    );
    expect(deleteButton).toBeTruthy();

    act(() => {
      deleteButton?.click();
    });

    const confirmButton = Array.from(
      document.body.querySelectorAll('button')
    ).find((btn) => btn.textContent?.trim() === 'Remove');
    expect(confirmButton).toBeTruthy();

    await act(async () => {
      confirmButton?.click();
    });

    expect(deleteFriend).toHaveBeenCalledWith('alice');
  });
});
