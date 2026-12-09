// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PlayerStatsSummary } from './PlayerStatsSummary';
import { apiFetch } from '../../../api/api';
import type { UserStats } from '../service/statsService';

vi.mock('../../../api/api', () => ({ apiFetch: vi.fn() }));

vi.mock('../../../locales/useLanguage', () => ({
  useLanguage: () => ({ t: () => '', language: 'en' }),
}));

function statsFor(username: string, matches: number): UserStats {
  return {
    username,
    matches,
    wins: 2,
    losses: 1,
    draws: 0,
    kills: 9,
    winRate: 0.5,
    xp: 340,
  };
}

const mountedRoots: Array<{
  root: ReturnType<typeof createRoot>;
  container: HTMLDivElement;
}> = [];

function renderSummary(username: string) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });

  act(() => root.render(<PlayerStatsSummary username={username} />));

  return { container, root };
}

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function values(container: HTMLElement): (string | null)[] {
  return Array.from(container.querySelectorAll('dd')).map(
    (value) => value.textContent
  );
}

beforeEach(() => {
  vi.mocked(apiFetch).mockReset();
});

afterEach(() => {
  for (const { root, container } of mountedRoots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }

  vi.clearAllMocks();
});

describe('PlayerStatsSummary', () => {
  it("requests and shows that player's stats", async () => {
    vi.mocked(apiFetch).mockResolvedValue(statsFor('raperez-', 4));

    const { container } = renderSummary('raperez-');
    await flush();

    expect(apiFetch).toHaveBeenCalledWith('/users/raperez-/stats', {
      method: 'GET',
    });
    expect(values(container)).toEqual(['4', '2', '1', '0', '50%', '9']);
  });

  it('shows nothing while the stats are loading', () => {
    vi.mocked(apiFetch).mockReturnValue(new Promise(() => undefined));

    const { container } = renderSummary('raperez-');

    expect(container.innerHTML).toBe('');
  });

  it('shows nothing when the request fails', async () => {
    vi.mocked(apiFetch).mockRejectedValue(new TypeError('Failed to fetch'));

    const { container } = renderSummary('raperez-');
    await flush();

    expect(container.innerHTML).toBe('');
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });

  it('never shows the previous player while another profile loads', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(statsFor('raperez-', 4));

    const { container, root } = renderSummary('raperez-');
    await flush();

    expect(values(container)[0]).toBe('4');

    vi.mocked(apiFetch).mockReturnValueOnce(new Promise(() => undefined));
    act(() => root.render(<PlayerStatsSummary username="brivera" />));

    expect(container.innerHTML).toBe('');
  });
});
