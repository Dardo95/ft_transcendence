// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { StatsPage } from './StatsPage';
import { apiFetch } from '../api/api';
import type {
  GlobalStats,
  MatchHistoryItem,
  MatchHistoryPage,
} from '../features/stats/service/statsService';

const authState = vi.hoisted(() => ({ user: { username: 'enogueir' } }));

vi.mock('../features/auth/store/useAuthStore', () => ({
  useAuthStore: (selector: (state: typeof authState) => unknown) =>
    selector(authState),
}));
vi.mock('../api/api', () => ({ apiFetch: vi.fn() }));
vi.mock('../locales/useLanguage', () => ({
  useLanguage: () => ({ t: () => '', language: 'en' }),
}));

const GLOBAL_STATS: GlobalStats = {
  totalPlayers: 7,
  totalMatches: 25,
  totalKills: 36,
  topMapId: 'map1',
  leaderboard: [
    {
      rank: 1,
      username: 'ozamora-',
      avatarUrl: null,
      xp: 190,
      matches: 8,
      wins: 4,
      losses: 3,
      draws: 1,
      kills: 11,
      winRate: 0.5,
    },
    {
      rank: 2,
      username: 'enogueir',
      avatarUrl: null,
      xp: 115,
      matches: 6,
      wins: 2,
      losses: 4,
      draws: 0,
      kills: 7,
      winRate: 0.33,
    },
  ],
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

const historyPage = (page: number, total = 1): MatchHistoryPage => ({
  data: [MATCH],
  total,
  page,
  limit: 10,
});

type Responder = (endpoint: string) => Promise<unknown>;

function mockApi(stats: Responder, matches: Responder) {
  vi.mocked(apiFetch).mockImplementation(
    (endpoint: string) =>
      (endpoint.startsWith('/stats/global') ? stats : matches)(
        endpoint
      ) as Promise<never>
  );
}

const roots: Array<{
  root: ReturnType<typeof createRoot>;
  el: HTMLDivElement;
}> = [];

function renderStats() {
  const el = document.createElement('div');
  document.body.append(el);
  const root = createRoot(el);
  roots.push({ root, el });
  act(() => {
    root.render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>
    );
  });
  return el;
}

const flush = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

const findButton = (el: HTMLElement, label: string) =>
  Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => b.textContent?.trim() === label
  );

const calledEndpoints = () =>
  vi.mocked(apiFetch).mock.calls.map(([endpoint]) => endpoint);

beforeEach(() => {
  vi.mocked(apiFetch).mockReset();
});
afterEach(() => {
  for (const { root, el } of roots.splice(0)) {
    act(() => root.unmount());
    el.remove();
  }
  vi.clearAllMocks();
});

describe('StatsPage', () => {
  it('renders global arena overview, leaderboard and match history', async () => {
    mockApi(
      () => Promise.resolve(GLOBAL_STATS),
      () => Promise.resolve(historyPage(1))
    );

    const el = renderStats();
    await flush();

    expect(calledEndpoints().sort()).toEqual([
      '/stats/global',
      '/users/me/matches?page=1&limit=10',
    ]);
    expect(
      Array.from(el.querySelectorAll('dl dd')).map((d) => d.textContent)
    ).toEqual(['7', '25', '36', 'Classic Arena']);

    const [leaderboard, history] = Array.from(el.querySelectorAll('table'));
    expect(leaderboard?.textContent).toContain('ozamora-');
    expect(leaderboard?.textContent).toContain('You');

    const row = history?.querySelector('tbody tr');
    expect(row?.textContent).toContain('Maze Arena');
    expect(row?.textContent).toContain('2:13');
    expect(row?.textContent).toContain('Win');

    const links = Array.from(
      history?.querySelectorAll<HTMLAnchorElement>('tbody a') ?? []
    ).map((a) => [a.textContent, a.getAttribute('href')]);
    expect(links).toContainEqual(['brivera', '/profile/brivera']);
    expect(links.some(([name]) => name === 'enogueir')).toBe(false);
    expect(el.querySelector('nav')).toBeNull();
  });

  it('shows loading state and recovers after global stats error retry', async () => {
    let calls = 0;
    mockApi(
      () =>
        ++calls === 1
          ? Promise.reject(new TypeError('Failed'))
          : Promise.resolve(GLOBAL_STATS),
      () => Promise.resolve(historyPage(1))
    );

    const el = renderStats();
    expect(el.querySelector('[role="status"]')?.getAttribute('aria-busy')).toBe(
      'true'
    );
    await flush();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load statistics'
    );

    act(() => findButton(el, 'Retry')?.click());
    await flush();
    expect(el.querySelector('[role="alert"]')).toBeNull();
    expect(el.querySelector('dl')?.textContent).toContain('Classic Arena');
  });

  it('shows empty states when there are no ranked players or matches', async () => {
    mockApi(
      () =>
        Promise.resolve({
          ...GLOBAL_STATS,
          totalMatches: 0,
          totalKills: 0,
          topMapId: null,
          leaderboard: [],
        }),
      () => Promise.resolve({ data: [], total: 0, page: 1, limit: 10 })
    );

    const el = renderStats();
    await flush();
    expect(el.textContent).toContain('No ranked players yet.');
    expect(el.textContent).toContain('No matches recorded yet.');
    expect(el.querySelector('table')).toBeNull();
  });

  it('pages through match history and isolates history errors', async () => {
    mockApi(
      () => Promise.resolve(GLOBAL_STATS),
      (ep) => {
        const page = Number(new URL(ep, 'http://x').searchParams.get('page'));
        return page === 2
          ? Promise.reject(new TypeError('Failed'))
          : Promise.resolve(historyPage(page, 25));
      }
    );

    const el = renderStats();
    await flush();
    expect(el.textContent).toContain('Page 1 of 3');
    expect(findButton(el, 'Previous')?.disabled).toBe(true);

    act(() => findButton(el, 'Next')?.click());
    await flush();
    expect(calledEndpoints()).toContain('/users/me/matches?page=2&limit=10');
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load your match history'
    );
    expect(el.querySelector('dl')?.textContent).toContain('Classic Arena');
  });
});
