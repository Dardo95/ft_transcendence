/**
 * Global render error boundary.
 * Category: Application Component
 *
 * Responsible for:
 * - Catching unexpected React render errors across routes.
 * - Presenting a styled recovery screen with navigation back to a safe route.
 *
 * Does not:
 * - Handle API or WebSocket errors (those are handled per feature).
 */

import { Component, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, Home, LogIn, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useLanguage } from '@/locales/useLanguage';

interface ErrorFallbackProps {
  onReset: () => void;
}

function ErrorFallback({ onReset }: ErrorFallbackProps) {
  const { t } = useLanguage();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const navigate = useNavigate();

  const homePath = isAuthenticated ? '/lobby' : '/login';
  const HomeIcon = isAuthenticated ? Home : LogIn;

  function handleReturnHome() {
    onReset();
    navigate(homePath, { replace: true });
  }

  return (
    <div className={UI.shell.centeredPage} role="alert">
      <div className={UI.shell.containerCompact}>
        <Card className={UI.card.header}>
          <div className={UI.badge.header}>
            <AlertTriangle className={UI.icon.xs} aria-hidden="true" />
            <span>{t('app.errorBoundary.badge') || 'UNEXPECTED ERROR'}</span>
          </div>

          <h1 className={UI.text.pageTitle}>
            {t('app.errorBoundary.title') || 'Something went wrong'}
          </h1>
          <p className={UI.text.pageSubtitle}>
            {t('app.errorBoundary.subtitle') ||
              'An unexpected error occurred while rendering this page. You can try again or return to a safe page.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" size="lg" onClick={handleReturnHome}>
              <HomeIcon className={UI.icon.sm} aria-hidden="true" />
              <span>
                {isAuthenticated
                  ? t('app.common.backToLobby') || 'Back to lobby'
                  : t('app.notFound.backHome') || 'Go to Login'}
              </span>
            </Button>

            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={onReset}
              className={UI.btn.secondary}
            >
              <RotateCcw className={UI.icon.sm} aria-hidden="true" />
              <span>{t('app.common.retry') || 'Retry'}</span>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  private readonly handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return <ErrorFallback onReset={this.handleReset} />;
    }

    return this.props.children;
  }
}

export function RouteErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
}
