// @vitest-environment happy-dom

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Footer } from './Footer';
import { useMatchGuardStore } from '../../../features/game/store/useMatchGuardStore';

const mountedRoots: Array<{
  root: ReturnType<typeof createRoot>;
  container: HTMLDivElement;
}> = [];

const abandon = vi.fn();

function LocationProbe() {
  const location = useLocation();

  return <span data-testid="location">{location.pathname}</span>;
}

function renderFooter() {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });

  act(() => {
    root.render(
      <MemoryRouter initialEntries={['/lobby']}>
        <Routes>
          <Route path="/terms" element={<span>terms page</span>} />
          <Route path="/privacy" element={<span>privacy page</span>} />
        </Routes>
        <Footer />
        <LocationProbe />
      </MemoryRouter>
    );
  });

  return container;
}

function link(container: HTMLDivElement, path: string) {
  return container.querySelector<HTMLAnchorElement>(`a[href="${path}"]`);
}

function currentPath(container: HTMLDivElement) {
  return container.querySelector('[data-testid="location"]')?.textContent;
}

beforeEach(() => {
  vi.clearAllMocks();
  useMatchGuardStore.getState().disarm();
});

afterEach(() => {
  for (const { root, container } of mountedRoots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }

  useMatchGuardStore.getState().disarm();
});

describe('Footer legal links', () => {
  it('asks for confirmation instead of navigating during a match', () => {
    useMatchGuardStore.getState().arm(abandon);

    const container = renderFooter();
    const terms = link(container, '/terms');

    expect(terms).not.toBeNull();

    act(() => terms?.click());

    expect(useMatchGuardStore.getState().open).toBe(true);
    expect(currentPath(container)).toBe('/lobby');
    expect(abandon).not.toHaveBeenCalled();
  });

  it('navigates after the player confirms the abandonment', () => {
    useMatchGuardStore.getState().arm(abandon);

    const container = renderFooter();

    act(() => link(container, '/privacy')?.click());
    act(() => useMatchGuardStore.getState().confirmAbandon());

    expect(abandon).toHaveBeenCalledTimes(1);
    expect(currentPath(container)).toBe('/privacy');
  });

  it('navigates right away when no match is armed', () => {
    const container = renderFooter();

    act(() => link(container, '/terms')?.click());

    expect(useMatchGuardStore.getState().open).toBe(false);
    expect(currentPath(container)).toBe('/terms');
  });
});
