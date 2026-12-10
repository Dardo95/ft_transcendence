// @vitest-environment happy-dom

import { GAME_DEFAULTS } from '@transcendence/shared';

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  COUNTDOWN_GO_MS,
  countdownNumberFromMs,
  nextServerCountdown,
  type CountdownStep,
  type ServerCountdownState,
} from './countdown';
import { CountdownOverlay } from './CountdownOverlay';

vi.mock('@/locales/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string) => (key === 'app.hud.countdownGo' ? '¡YA!' : ''),
  }),
}));

const mountedRoots: Array<{
  root: ReturnType<typeof createRoot>;
  container: HTMLDivElement;
}> = [];

function renderOverlay(step: CountdownStep | null) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });

  act(() => {
    root.render(<CountdownOverlay step={step} />);
  });

  return container;
}

afterEach(() => {
  for (const { root, container } of mountedRoots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }
});

describe('countdownNumberFromMs', () => {
  it('maps remaining milliseconds to 3, 2, 1 and null', () => {
    expect(countdownNumberFromMs(GAME_DEFAULTS.countdownMs)).toBe(3);
    expect(countdownNumberFromMs(2500)).toBe(3);
    expect(countdownNumberFromMs(2001)).toBe(3);
    expect(countdownNumberFromMs(2000)).toBe(2);
    expect(countdownNumberFromMs(1001)).toBe(2);
    expect(countdownNumberFromMs(1000)).toBe(1);
    expect(countdownNumberFromMs(1)).toBe(1);
    expect(countdownNumberFromMs(0)).toBeNull();
    expect(countdownNumberFromMs(-100)).toBeNull();
    expect(countdownNumberFromMs(Number.NaN)).toBeNull();
  });

  it('clamps values above 3 seconds to 3', () => {
    expect(countdownNumberFromMs(5000)).toBe(3);
  });
});

describe('CountdownOverlay', () => {
  it('renders nothing when step is null', () => {
    const container = renderOverlay(null);
    expect(container.textContent).toBe('');
  });

  it('renders numeric countdown steps', () => {
    const container = renderOverlay(3);
    expect(container.textContent).toBe('3');
  });

  it('renders the localized GO label', () => {
    const container = renderOverlay('GO');
    expect(container.textContent).toBe('¡YA!');
  });
});

describe('nextServerCountdown', () => {
  const idle: ServerCountdownState = {
    wasInCountdown: false,
    fallbackRemainingMs: null,
    goRemainingMs: 0,
  };

  it('uses the server-provided remaining time', () => {
    const { state, step } = nextServerCountdown(
      idle,
      { status: 'COUNTDOWN', countdownRemainingMs: 2500 },
      0
    );

    expect(step).toBe(3);
    expect(state).toEqual({
      wasInCountdown: true,
      fallbackRemainingMs: 2500,
      goRemainingMs: 0,
    });
  });

  it('falls back to GAME_DEFAULTS.countdownMs and decrements', () => {
    const first = nextServerCountdown(idle, { status: 'COUNTDOWN' }, 0);

    expect(first.step).toBe(3);
    expect(first.state.fallbackRemainingMs).toBe(GAME_DEFAULTS.countdownMs);

    const second = nextServerCountdown(
      first.state,
      { status: 'COUNTDOWN' },
      500
    );

    expect(second.state.fallbackRemainingMs).toBe(
      GAME_DEFAULTS.countdownMs - 500
    );
  });

  it('resets the state when the match finishes', () => {
    const inCountdown: ServerCountdownState = {
      wasInCountdown: true,
      fallbackRemainingMs: 1500,
      goRemainingMs: 0,
    };

    const { state, step } = nextServerCountdown(
      inCountdown,
      { status: 'FINISHED' },
      100
    );

    expect(step).toBeNull();
    expect(state).toEqual({
      wasInCountdown: false,
      fallbackRemainingMs: null,
      goRemainingMs: 0,
    });
  });

  it('flashes GO when the match starts running', () => {
    const { state, step } = nextServerCountdown(
      { wasInCountdown: true, fallbackRemainingMs: null, goRemainingMs: 0 },
      { status: 'RUNNING' },
      0
    );

    expect(step).toBe('GO');
    expect(state.goRemainingMs).toBe(COUNTDOWN_GO_MS);
    expect(state.wasInCountdown).toBe(false);
    expect(state.fallbackRemainingMs).toBeNull();
  });

  it('keeps flashing GO while the flash lasts', () => {
    const { state, step } = nextServerCountdown(
      { wasInCountdown: false, fallbackRemainingMs: null, goRemainingMs: 300 },
      { status: 'RUNNING' },
      100
    );

    expect(step).toBe('GO');
    expect(state.goRemainingMs).toBe(200);
  });

  it('clears GO once the flash is exhausted', () => {
    const { state, step } = nextServerCountdown(
      { wasInCountdown: false, fallbackRemainingMs: null, goRemainingMs: 100 },
      { status: 'RUNNING' },
      200
    );

    expect(step).toBeNull();
    expect(state.goRemainingMs).toBe(0);
  });

  it('leaves an idle snapshot untouched', () => {
    const { state, step } = nextServerCountdown(
      idle,
      { status: 'RUNNING' },
      16
    );

    expect(step).toBeNull();
    expect(state).toEqual(idle);
  });

  it('does not flash GO for statuses other than RUNNING', () => {
    const { state, step } = nextServerCountdown(
      { wasInCountdown: true, fallbackRemainingMs: null, goRemainingMs: 0 },
      { status: 'OVERTIME' },
      16
    );

    expect(step).toBeNull();
    expect(state.goRemainingMs).toBe(0);
    expect(state.wasInCountdown).toBe(false);
  });
});
