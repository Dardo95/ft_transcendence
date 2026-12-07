import { Loader2Icon, WifiOffIcon } from 'lucide-react';

import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '@/locales/useLanguage';

/**
 * Overlay centrado sobre el tablero durante una caída temporal de red
 * o socket en una partida activa (GAME-F-11). Desaparece en cuanto el
 * cliente se reconecta y recibe el snapshot actualizado del servidor.
 */
export function ReconnectingOverlay() {
  const { t } = useLanguage();

  return (
    <div
      className={UI.game.reconnectingOverlay}
      role="status"
      aria-live="assertive"
    >
      <div className={UI.game.reconnectingCard}>
        <div className={UI.game.reconnectingIconWrap} aria-hidden="true">
          <WifiOffIcon className={UI.icon.md} />
        </div>
        <div className={UI.game.reconnectingTitleRow}>
          <Loader2Icon
            className={UI.game.reconnectingSpinner}
            aria-hidden="true"
          />
          <p className={UI.game.reconnectingTitle}>
            {t('app.game.reconnecting.title') || 'Reconnecting...'}
          </p>
        </div>
        <p className={UI.game.reconnectingSubtitle}>
          {t('app.game.reconnecting.subtitle') ||
            'Connection lost. Trying to resume the match...'}
        </p>
      </div>
    </div>
  );
}
