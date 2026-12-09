// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { IncomingFriendRequest } from './IncomingFriendRequest';

const mocks = vi.hoisted(() => ({
  toastError: vi.fn(),
  acceptFriendRequest: vi.fn<(id: number) => Promise<void>>(),
  rejectFriendRequest: vi.fn<(id: number) => Promise<void>>(),
  requests: [
    { id: 7, createdAt: '2026-01-01', from: { id: 2, username: 'bob' } },
  ],
}));

vi.mock('sonner', () => ({
  toast: {
    error: mocks.toastError,
  },
}));

vi.mock('../store/useFriendsStore', () => ({
  useFriendsStore: () => ({
    incomingFriendRequests: mocks.requests,
    acceptFriendRequest: mocks.acceptFriendRequest,
    rejectFriendRequest: mocks.rejectFriendRequest,
  }),
}));

vi.mock('@/locales/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string) =>
      (
        ({
          'app.friends.friendRequestText': 'sent you a friend request.',
          'app.lobby.acceptButton': 'Accept',
          'app.friends.rejectButton': 'Reject',
          'app.friends.acceptRequestError':
            'Could not accept the friend request. Try again.',
          'app.friends.rejectRequestError':
            'Could not reject the friend request. Try again.',
        }) as Record<string, string>
      )[key] ?? '',
  }),
}));

const mountedRoots: Array<{
  root: ReturnType<typeof createRoot>;
  container: HTMLDivElement;
}> = [];

function renderComponent() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });

  act(() => {
    root.render(<IncomingFriendRequest />);
  });

  return container;
}

beforeEach(() => {
  mocks.toastError.mockReset();
  mocks.acceptFriendRequest.mockReset();
  mocks.rejectFriendRequest.mockReset();
});

afterEach(() => {
  for (const { root, container } of mountedRoots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }
});

describe('IncomingFriendRequest async states', () => {
  it('disables buttons while an accept request is pending and re-enables on error', async () => {
    let rejectPromise: (error: Error) => void = () => undefined;
    mocks.acceptFriendRequest.mockImplementation(
      () =>
        new Promise<void>((_, reject) => {
          rejectPromise = reject;
        })
    );

    const container = renderComponent();
    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons).toHaveLength(2);

    act(() => {
      buttons[0].click();
    });

    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(true);
    expect(mocks.acceptFriendRequest).toHaveBeenCalledWith(7);

    await act(async () => {
      rejectPromise(new Error('network down'));
      await Promise.resolve();
    });

    expect(mocks.toastError).toHaveBeenCalledWith(
      'Could not accept the friend request. Try again.'
    );
    expect(buttons[0].disabled).toBe(false);
    expect(buttons[1].disabled).toBe(false);
  });

  it('shows a localized error toast when rejecting a request fails', async () => {
    mocks.rejectFriendRequest.mockRejectedValue(new Error('server error'));

    const container = renderComponent();
    const buttons = Array.from(container.querySelectorAll('button'));

    await act(async () => {
      buttons[1].click();
      await Promise.resolve();
    });

    expect(mocks.rejectFriendRequest).toHaveBeenCalledWith(7);
    expect(mocks.toastError).toHaveBeenCalledWith(
      'Could not reject the friend request. Try again.'
    );
  });
});
