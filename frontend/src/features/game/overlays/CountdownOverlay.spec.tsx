// @vitest-environment happy-dom

import { GAME_DEFAULTS } from '@transcendence/shared';

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { countdownNumberFromMs, type CountdownStep } from '../hud/countdown';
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
