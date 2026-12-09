import { Loader2Icon } from 'lucide-react';

import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '@/locales/useLanguage';

/**
 * Overlay centrado sobre el tablero mientras se establece la conexión
 * inicial con la partida en el servidor.
 */
export function LoadingOverlay() {
  const { t } = useLanguage();

  return (
    <div
      className={UI.game.overlayBackdrop}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className={UI.game.overlayCard}>
        <Loader2Icon className={UI.game.overlaySpinner} aria-hidden="true" />
        <p className={UI.game.overlayDescription}>
          {t('app.common.connecting') || 'Connecting...'}
        </p>
      </div>
    </div>
  );
}
