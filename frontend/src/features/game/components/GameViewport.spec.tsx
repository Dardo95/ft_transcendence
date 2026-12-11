// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from 'vitest';
import type { GamePlayerSnapshot, GameSnapshot } from '@transcendence/shared';

import type {
  GameEngineCallbacks,
  GameEngineOptions,
} from '../engine/GameEngine';
import { buildHudModel, type HudFlash } from '../hud/hudModel';
import type { GameJoinFailure } from '../net/gameConnection';
import { useMatchGuardStore } from '../store/useMatchGuardStore';
import { GameViewport } from './GameViewport';

/**
 * Smoke coverage for the callback wiring of GameViewport: the
 * engine is faked so every `GameEngineCallbacks` entry can be
 * fired by hand and asserted against the rendered UI. This is the
 * safety net for extracting the engine lifecycle into hooks.
 */
interface FakeEngine {
  options: GameEngineOptions;
  start: Mock;
  destroy: Mock;
  startDemo: Mock;
  abandon: Mock;
  setFitWholeMap: Mock;
  setFocusedPlayerId: Mock;
}

const harness = vi.hoisted(() => ({ instances: [] as FakeEngine[] }));

vi.mock('../engine/GameEngine', () => ({
  GameEngine: class {
    readonly options: GameEngineOptions;
    readonly start = vi.fn();
    readonly destroy = vi.fn();
    readonly startDemo = vi.fn();
    readonly abandon = vi.fn();
    readonly setFitWholeMap = vi.fn();
    readonly setFocusedPlayerId = vi.fn();

    constructor(options: GameEngineOptions) {
      this.options = options;
      harness.instances.push(this);
    }
  },
}));

// Sin traducciones: los textos asertados son los fallbacks `||`.
vi.mock('../../../locales/useLanguage', () => ({
  useLanguage: () => ({ t: () => '' }),
}));

// Evita llamadas de red al resolver avatares de los rivales.
vi.mock('../hud/usePlayerAvatars', () => ({
  usePlayerAvatars: () => ({}),
}));

interface ViewportProps {
  demo?: boolean;
  onJoinFailure?: (reason: GameJoinFailure) => void;
  onSnapshotUpdate?: (snapshot: GameSnapshot) => void;
}

interface RenderedViewport {
  container: HTMLDivElement;
  root: ReturnType<typeof createRoot>;
}

const mountedRoots: RenderedViewport[] = [];

const players: GamePlayerSnapshot[] = [
  {
    id: 'p1',
    displayName: 'Ada',
    isBot: false,
    position: { x: 1, y: 1 },
    alive: true,
    bombCapacity: 1,
    blastRadius: 2,
    speed: 1.5,
  },
  {
    id: 'p2',
    displayName: 'Bren',
    isBot: true,
    position: { x: 9, y: 9 },
    alive: true,
    bombCapacity: 1,
    blastRadius: 1,
    speed: 1,
  },
];

const snapshot: GameSnapshot = {
  gameId: 'game-42',
  mode: 'PUBLIC',
  status: 'RUNNING',
  serverNowMs: 60_000,
  elapsedMs: 30_000,
  board: { width: 13, height: 11, tiles: [] },
  players: [],
  bombs: [],
  explosions: [],
  powerUps: [],
  winnerId: null,
};

function makeHudModel() {
  return buildHudModel(players, [], 'p1', 30_000, {
    mapWidth: 13,
    mapHeight: 11,
    mapId: 'MAP1',
    gameId: 'game-42',
  });
}

function renderViewport(props: ViewportProps = {}): RenderedViewport {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ container, root });

  act(() => {
    root.render(
      <MemoryRouter initialEntries={['/game/game-42']}>
        <Routes>
          <Route path="/game/:id" element={<GameViewport {...props} />} />
          <Route path="/lobby" element={<div data-testid="lobby" />} />
        </Routes>
      </MemoryRouter>
    );
  });

  return { container, root };
}

function callbacks(): GameEngineCallbacks {
  const engine = harness.instances[harness.instances.length - 1];

  if (!engine) {
    throw new Error('GameEngine was not created');
  }

  return engine.options.callbacks;
}

function buttonNamed(
  container: Element,
  label: string
): HTMLButtonElement | null {
  const buttons = container.querySelectorAll<HTMLButtonElement>('button');

  for (const button of buttons) {
    if (button.textContent === label) {
      return button;
    }
  }

  return null;
}

function unmountViewport({ container, root }: RenderedViewport): void {
  act(() => root.unmount());
  container.remove();
  mountedRoots.pop();
}

beforeEach(() => {
  harness.instances.length = 0;
  useMatchGuardStore.getState().disarm();
});

afterEach(() => {
  for (const { container, root } of mountedRoots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }

  vi.clearAllMocks();
});

describe('GameViewport engine wiring', () => {
  it('creates and starts the engine, destroying it on unmount', () => {
    const rendered = renderViewport();

    expect(harness.instances).toHaveLength(1);
    expect(harness.instances[0].options.server).toBe(true);
    expect(harness.instances[0].options.demoPaused).toBe(false);
    expect(harness.instances[0].start).toHaveBeenCalledTimes(1);
    expect(callbacks().onHud).toEqual(expect.any(Function));

    unmountViewport(rendered);

    expect(harness.instances[0].destroy).toHaveBeenCalledTimes(1);
  });

  it('hides the loading overlay once the engine reports server mode', () => {
    const { container } = renderViewport();

    expect(container.textContent).toContain('Connecting...');

    act(() => callbacks().onMode('server'));

    expect(container.textContent).not.toContain('Connecting...');
  });

  it('renders the topbar and sidebar from hud updates', () => {
    const { container } = renderViewport();

    act(() => callbacks().onMode('server'));
    act(() => callbacks().onHud(makeHudModel()));

    const sidebar = container.querySelector('[aria-label="Game sidebar"]');

    expect(container.querySelector('header')).not.toBeNull();
    expect(container.textContent).toContain('Practice match');
    expect(sidebar?.textContent).toContain('Bren');
    expect(container.querySelector('[aria-label="Leave"]')).not.toBeNull();
  });

  it('mirrors countdown steps into the countdown overlay', () => {
    const { container } = renderViewport();

    act(() => callbacks().onMode('server'));
    act(() => callbacks().onCountdown?.(3));

    expect(container.querySelector('[role="status"]')?.textContent).toBe('3');

    act(() => callbacks().onCountdown?.(null));

    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it('shows the end screen and reopens it on a new result', () => {
    const { container } = renderViewport();

    act(() => callbacks().onMode('server'));
    act(() => callbacks().onEndScreen('dead', null));

    expect(container.textContent).toContain('You are dead');

    const keepWatching = buttonNamed(container, 'Keep watching');

    expect(keepWatching).not.toBeNull();
    act(() => keepWatching?.click());
    expect(container.textContent).not.toContain('You are dead');

    act(() => callbacks().onEndScreen('victory', null));

    expect(container.textContent).toContain('You win');
  });

  it('flags reconnection while a match is active', () => {
    const { container } = renderViewport();

    act(() => callbacks().onReconnecting?.(true));

    expect(container.textContent).toContain('Reconnecting...');

    act(() => callbacks().onReconnecting?.(false));

    expect(container.textContent).not.toContain('Reconnecting...');
  });

  it('surfaces join failures and reports them to the parent', () => {
    const onJoinFailure = vi.fn();
    const { container } = renderViewport({ onJoinFailure });

    act(() => callbacks().onJoinFailed('rejected'));

    expect(container.textContent).toContain('Match not found');
    expect(container.textContent).not.toContain('Connecting...');
    expect(onJoinFailure).toHaveBeenCalledWith('rejected');
  });

  it('recreates the engine when the renderer failure is retried', () => {
    const { container } = renderViewport();

    act(() => callbacks().onRendererFailed?.());

    const error = container.textContent;

    expect(error).toContain('Could not start the game renderer');

    const retry = buttonNamed(container, 'Retry');

    expect(retry).not.toBeNull();
    act(() => retry?.click());

    expect(harness.instances).toHaveLength(2);
    expect(harness.instances[0].destroy).toHaveBeenCalledTimes(1);
    expect(harness.instances[1].start).toHaveBeenCalledTimes(1);
  });

  it('arms the match guard only while a server match runs', () => {
    const rendered = renderViewport();

    expect(useMatchGuardStore.getState().armed).toBe(false);

    act(() => callbacks().onMode('server'));

    const guard = useMatchGuardStore.getState();

    expect(guard.armed).toBe(true);
    expect(guard.abandon).toEqual(expect.any(Function));

    act(() => guard.abandon?.());
    expect(harness.instances[0].abandon).toHaveBeenCalledTimes(1);

    unmountViewport(rendered);

    expect(useMatchGuardStore.getState().armed).toBe(false);
  });

  it('keeps the demo paused until the start overlay is pressed', () => {
    const { container } = renderViewport({ demo: true });

    expect(harness.instances[0].options.demoPaused).toBe(true);
    expect(container.textContent).toContain('Start demo');

    const start = buttonNamed(container, 'Start demo');

    expect(start).not.toBeNull();
    act(() => start?.click());

    expect(harness.instances[0].startDemo).toHaveBeenCalledTimes(1);
    expect(container.textContent).not.toContain('Start demo');
  });

  it('forwards hud flashes to the sidebar stats', () => {
    const { container } = renderViewport();
    const flash: HudFlash = { kind: 'statUp', stats: ['speed'] };

    act(() => callbacks().onMode('server'));
    act(() => callbacks().onHud(makeHudModel()));
    act(() => callbacks().onHudFlash?.(flash));

    expect(container.querySelector('.ring-primary')).not.toBeNull();
  });

  it('forwards new snapshots to the parent callback', () => {
    const onSnapshotUpdate = vi.fn();

    renderViewport({ onSnapshotUpdate });

    act(() => callbacks().onSnapshotUpdate?.(snapshot));

    expect(onSnapshotUpdate).toHaveBeenCalledTimes(1);
    expect(onSnapshotUpdate).toHaveBeenCalledWith(snapshot);
  });
});
