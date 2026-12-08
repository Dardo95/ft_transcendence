// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { StatsPage } from './StatsPage';
import { apiFetch } from '../api/api';
import type {
  MatchHistoryItem,
  MatchHistoryPage,
  UserStats,
} from '../features/stats/service/statsService';

const authState = vi.hoisted(() => ({ user: { username: 'enogueir' } }));

vi.mock('../features/auth/store/useAuthStore', () => ({
  useAuthStore: (selector: (state: typeof authState) => unknown) =>
    selector(authState),
}));

vi.mock('../api/api', () => ({ apiFetch: vi.fn() }));

// Empty translations: every component falls back to its English text.
vi.mock('../locales/useLanguage', () => ({
  useLanguage: () => ({ t: () => '', language: 'en' }),
}));

const STATS: UserStats = {
  username: 'enogueir',
  matches: 25,
  wins: 7,
  losses: 14,
  draws: 4,
  kills: 36,
  winRate: 0.28,
  xp: 75,
};

const MATCH: MatchHistoryItem = {
  matchId: 1,
  gameMode: 'PUBLIC',
  mapId: 'map2',
  createdAt: '2026-10-29T16:00:47.000Z',
  finishedAt: '2026-10-29T16:03:00.000Z',
  result: 'WIN',
  kills: 3,
  position: 1,
  players: [
    { username: 'enogueir', result: 'WIN', kills: 3, position: 1 },
    { username: 'brivera', result: 'LOSS', kills: 1, position: 2 },
    { username: 'raperez-', result: 'LOSS', kills: 0, position: 3 },
  ],
};

function historyPage(page: number, total = 1): MatchHistoryPage {
  return { data: [MATCH], total, page, limit: 10 };
}

type Responder = (endpoint: string) => Promise<unknown>;

// Answers each endpoint with its own handler, so stats and history can
// succeed or fail independently.
function mockApi(stats: Responder, matches: Responder) {
  vi.mocked(apiFetch).mockImplementation(
    (endpoint: string) =>
      (endpoint.startsWith('/users/me/stats') ? stats : matches)(
        endpoint
      ) as Promise<never>
  );
}

const mountedRoots: Array<{
  root: ReturnType<typeof createRoot>;
  container: HTMLDivElement;
}> = [];

function renderStats() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });

  act(() => {
    root.render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>
    );
  });

  return container;
}

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function findButton(container: HTMLElement, label: string) {
  return Array.from(
    container.querySelectorAll<HTMLButtonElement>('button')
  ).find((button) => button.textContent?.trim() === label);
}

function calledEndpoints(): string[] {
  return vi.mocked(apiFetch).mock.calls.map(([endpoint]) => endpoint);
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

describe('StatsPage', () => {
  it('requests the stats and the first history page', async () => {
    mockApi(
      () => Promise.resolve(STATS),
      () => Promise.resolve(historyPage(1))
    );

    renderStats();
    await flush();

    // Both requests run in parallel, so their order does not matter.
    expect(calledEndpoints().sort()).toEqual([
      '/users/me/matches?page=1&limit=10',
      '/users/me/stats',
    ]);
  });

  it('shows a loading state while the data is on its way', () => {
    mockApi(
      () => new Promise(() => undefined),
      () => new Promise(() => undefined)
    );

    const container = renderStats();
    const status = container.querySelector('[role="status"]');

    expect(status?.getAttribute('aria-busy')).toBe('true');
    expect(status?.textContent).toContain('Loading statistics...');
  });

  it('renders the summary totals and the level bar', async () => {
    mockApi(
      () => Promise.resolve(STATS),
      () => Promise.resolve(historyPage(1))
    );

    const container = renderStats();
    await flush();

    const values = Array.from(container.querySelectorAll('dl dd')).map(
      (value) => value.textContent
    );

    expect(values).toEqual(['25', '7', '14', '4', '28%', '36']);
    expect(
      container
        .querySelector('[role="progressbar"]')
        ?.getAttribute('aria-valuenow')
    ).toBe('75');
  });

  it('shows an error for the summary and recovers after a retry', async () => {
    let statsCalls = 0;
    mockApi(
      () => {
        statsCalls += 1;
        return statsCalls === 1
          ? Promise.reject(new TypeError('Failed to fetch'))
          : Promise.resolve(STATS);
      },
      () => Promise.resolve(historyPage(1))
    );

    const container = renderStats();
    await flush();

    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load your statistics'
    );

    act(() => findButton(container, 'Retry')?.click());
    await flush();

    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.querySelector('dl')?.textContent).toContain('28%');
    expect(statsCalls).toBe(2);
  });

  it('renders each match with map name, duration, result and position', async () => {
    mockApi(
      () => Promise.resolve(STATS),
      () => Promise.resolve(historyPage(1))
    );

    const container = renderStats();
    await flush();

    const row = container.querySelector('tbody tr');

    expect(row?.textContent).toContain('Maze Arena');
    expect(row?.textContent).toContain('2:13');
    expect(row?.textContent).toContain('Win');
    expect(row?.textContent).toContain('#1');
    expect(row?.textContent).toContain('PUBLIC');
  });

  it('lists the opponents as profile links and leaves the player out', async () => {
    mockApi(
      () => Promise.resolve(STATS),
      () => Promise.resolve(historyPage(1))
    );

    const container = renderStats();
    await flush();

    const links = Array.from(
      container.querySelectorAll<HTMLAnchorElement>('tbody a')
    ).map((link) => [link.textContent, link.getAttribute('href')]);

    expect(links).toContainEqual(['brivera', '/profile/brivera']);
    expect(links).toContainEqual(['raperez-', '/profile/raperez-']);
    expect(links.some(([name]) => name === 'enogueir')).toBe(false);
  });

  it('shows an empty state when there are no matches yet', async () => {
    mockApi(
      () => Promise.resolve({ ...STATS, matches: 0 }),
      () => Promise.resolve({ data: [], total: 0, page: 1, limit: 10 })
    );

    const container = renderStats();
    await flush();

    expect(container.textContent).toContain('No matches recorded yet.');
    expect(container.querySelector('table')).toBeNull();
  });

  it('pages through the history', async () => {
    mockApi(
      () => Promise.resolve(STATS),
      (endpoint) => {
        const page = Number(
          new URL(endpoint, 'http://x').searchParams.get('page')
        );
        return Promise.resolve(historyPage(page, 25));
      }
    );

    const container = renderStats();
    await flush();

    expect(container.textContent).toContain('Page 1 of 3');
    expect(findButton(container, 'Previous')?.disabled).toBe(true);

    act(() => findButton(container, 'Next')?.click());
    await flush();

    expect(calledEndpoints()).toContain('/users/me/matches?page=2&limit=10');
    expect(container.textContent).toContain('Page 2 of 3');
    expect(findButton(container, 'Previous')?.disabled).toBe(false);
  });

  it('hides the pagination when everything fits in one page', async () => {
    mockApi(
      () => Promise.resolve(STATS),
      () => Promise.resolve(historyPage(1))
    );

    const container = renderStats();
    await flush();

    expect(container.querySelector('nav')).toBeNull();
    expect(findButton(container, 'Next')).toBeUndefined();
  });

  it('keeps the summary visible when only the history fails', async () => {
    mockApi(
      () => Promise.resolve(STATS),
      () => Promise.reject(new TypeError('Failed to fetch'))
    );

    const container = renderStats();
    await flush();

    const alerts = container.querySelectorAll('[role="alert"]');

    expect(alerts).toHaveLength(1);
    expect(alerts[0].textContent).toContain(
      'Could not load your match history'
    );
    expect(container.querySelector('dl')?.textContent).toContain('28%');
  });
});
