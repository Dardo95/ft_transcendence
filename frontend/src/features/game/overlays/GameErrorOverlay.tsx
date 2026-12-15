/**
 * Unified error overlay for join failures, connection timeouts, and renderer errors.
 */
import { TriangleAlertIcon } from 'lucide-react';

import { UI } from '@/components/layout/layoutStyles';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/locales/useLanguage';

interface GameErrorOverlayProps {
  title: string;
  description: string;
  onRetry?: () => void;
  onReturnToLobby?: () => void;
}

/** Renders a centered error card over the canvas with optional retry and lobby actions. */
export function GameErrorOverlay({
  title,
  description,
  onRetry,
  onReturnToLobby,
}: GameErrorOverlayProps) {
  const { t } = useLanguage();
  const hasActions = Boolean(onRetry || onReturnToLobby);

  return (
    <div className={UI.game.overlayBackdrop} role="alert">
      <div className={UI.game.overlayCard}>
        <div className={UI.game.overlayIconWrap} aria-hidden="true">
          <TriangleAlertIcon className={UI.icon.md} />
        </div>
        <p className={UI.game.overlayTitle}>{title}</p>
        <p className={UI.game.overlayDescription}>{description}</p>
        {hasActions && (
          <div className={UI.game.overlayActions}>
            {onRetry && (
              <Button type="button" size="lg" onClick={onRetry}>
                {t('app.common.retry') || 'Retry'}
              </Button>
            )}
            {onReturnToLobby && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onReturnToLobby}
              >
                {t('app.common.backToLobby') || 'Back to lobby'}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
