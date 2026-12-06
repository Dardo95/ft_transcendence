// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useLanguageStore } from '@/locales/useLanguageStore';
import { ErrorBoundary } from './ErrorBoundary';

function ThrowingComponent({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Simulated render crash');
  }

  return <div>Healthy content</div>;
}

describe('ErrorBoundary', () => {
  let container: HTMLDivElement;
  let root: Root;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    useLanguageStore.getState().setLanguage('en');
    useAuthStore.setState({ isAuthenticated: true });
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    consoleErrorSpy.mockRestore();
  });

  it('renders children normally when no render error occurs', () => {
    act(() => {
      root.render(
        <MemoryRouter>
          <ErrorBoundary>
            <ThrowingComponent shouldThrow={false} />
          </ErrorBoundary>
        </MemoryRouter>
      );
    });

    expect(container.textContent).toContain('Healthy content');
  });

  it('shows a recovery screen with Back to lobby button when a child throws', () => {
    act(() => {
      root.render(
        <MemoryRouter initialEntries={['/broken']}>
          <ErrorBoundary>
            <Routes>
              <Route
                path="/broken"
                element={<ThrowingComponent shouldThrow />}
              />
              <Route path="/lobby" element={<div>Lobby destination</div>} />
            </Routes>
          </ErrorBoundary>
        </MemoryRouter>
      );
    });

    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    expect(container.textContent).toContain('Something went wrong');

    const backButton = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Back to lobby')
    );
    expect(backButton).toBeDefined();

    act(() => {
      backButton?.click();
    });

    expect(container.textContent).toContain('Lobby destination');
  });

  it('navigates unauthenticated users to /login when returning', () => {
    useAuthStore.setState({ isAuthenticated: false });

    act(() => {
      root.render(
        <MemoryRouter initialEntries={['/broken']}>
          <ErrorBoundary>
            <Routes>
              <Route
                path="/broken"
                element={<ThrowingComponent shouldThrow />}
              />
              <Route path="/login" element={<div>Login destination</div>} />
            </Routes>
          </ErrorBoundary>
        </MemoryRouter>
      );
    });

    const loginButton = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Go to Login')
    );
    expect(loginButton).toBeDefined();

    act(() => {
      loginButton?.click();
    });

    expect(container.textContent).toContain('Login destination');
  });

  it('recovers in place when clicking Retry after the error condition clears', () => {
    let broken = true;
    function FlakyComponent() {
      if (broken) {
        throw new Error('Transient crash');
      }
      return <div>Recovered view</div>;
    }

    act(() => {
      root.render(
        <MemoryRouter>
          <ErrorBoundary>
            <FlakyComponent />
          </ErrorBoundary>
        </MemoryRouter>
      );
    });

    expect(container.textContent).toContain('Something went wrong');

    broken = false;
    const retryButton = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Retry')
    );
    expect(retryButton).toBeDefined();

    act(() => {
      retryButton?.click();
    });

    expect(container.textContent).toContain('Recovered view');
  });
});
