// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GamePlayerSnapshot } from '@transcendence/shared';

import { GameTopBar } from './GameTopBar';
import { buildHudModel } from './hudModel';

vi.mock('../../../locales/useLanguage', () => ({
  useLanguage: () => ({ t: () => '' }),
}));

const mountedRoots: Array<{
  root: ReturnType<typeof createRoot>;
  container: HTMLDivElement;
}> = [];

function makePlayers(): GamePlayerSnapshot[] {
  return [
    {
      id: 'p1',
      displayName: 'Alice',
      isBot: false,
      position: { x: 1, y: 1 },
      alive: true,
      bombCapacity: 1,
      blastRadius: 1,
      speed: 4,
    },
  ];
}

function renderTopBar(
  model: ReturnType<typeof buildHudModel>,
  showMap?: boolean
) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });

  act(() => {
    root.render(
      <GameTopBar
        model={model}
        isFullscreen={false}
        onToggleFullscreen={() => undefined}
        showMap={showMap}
      />
    );
  });

  return container;
}

afterEach(() => {
  for (const { root, container } of mountedRoots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }
});

describe('GameTopBar', () => {
  it('renders the map stat pill by default when mapId is truthy', () => {
    const model = buildHudModel(makePlayers(), [], 'p1', 10_000, {
      mapWidth: 13,
      mapHeight: 11,
      mapId: 'MAP1',
      gameId: 'game-1',
    });

    const container = renderTopBar(model);

    expect(container.textContent).toContain('Map');
    expect(container.textContent).toContain('MAP1');
  });

  it('hides the map stat pill when showMap is false', () => {
    const model = buildHudModel(makePlayers(), [], 'p1', 10_000, {
      mapWidth: 13,
      mapHeight: 11,
      mapId: 'MAP1',
      gameId: 'game-1',
    });

    const container = renderTopBar(model, false);

    expect(container.textContent).not.toContain('Map');
    expect(container.textContent).not.toContain('MAP1');
  });

  it('hides the map stat pill when mapId is empty', () => {
    const model = buildHudModel(makePlayers(), [], 'p1', 10_000, {
      mapWidth: 13,
      mapHeight: 11,
      mapId: '',
      gameId: 'game-1',
    });

    const container = renderTopBar(model, true);

    expect(container.textContent).not.toContain('Map');
  });
});
