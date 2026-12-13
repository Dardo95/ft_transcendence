/**
 * Reconnection overlay shown during temporary network drops in an active match (GAME-F-11).
 */
import { Loader2Icon, WifiOffIcon } from 'lucide-react';

import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '@/locales/useLanguage';

/**
 * Displays a centered reconnecting banner until the socket recovers and receives a snapshot.
 */
export function ReconnectingOverlay() {
  const { t } = useLanguage();

  return (
    <div
      className={UI.game.overlayBackdrop}
      role="status"
      aria-live="assertive"
    >
      <div className={UI.game.overlayCard}>
        <div className={UI.game.overlayIconWrap} aria-hidden="true">
          <WifiOffIcon className={UI.icon.md} />
        </div>
        <div className={UI.game.overlayTitleRow}>
          <Loader2Icon
            className={UI.game.overlaySpinnerSm}
            aria-hidden="true"
          />
          <p className={UI.game.overlayTitle}>
            {t('app.game.reconnecting.title') || 'Reconnecting...'}
          </p>
        </div>
        <p className={UI.game.overlayDescription}>
          {t('app.game.reconnecting.subtitle') ||
            'Connection lost. Trying to resume the match...'}
        </p>
      </div>
    </div>
  );
}
