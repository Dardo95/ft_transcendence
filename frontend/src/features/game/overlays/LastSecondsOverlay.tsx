import { SkullIcon, TimerIcon, type LucideIcon } from 'lucide-react';

import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '@/locales/useLanguage';

export type LastSecondsKind = 'finalSeconds' | 'suddenDeath';

interface LastSecondsOverlayProps {
  kind: LastSecondsKind;
}

const ICONS: Record<LastSecondsKind, LucideIcon> = {
  finalSeconds: TimerIcon,
  suddenDeath: SkullIcon,
};

/**
 * Aviso temporal centrado sobre el canvas: cuenta atrás de
 * los últimos segundos del reloj regular y anuncio de muerte
 * súbita al llegar a 0. Usa los tokens semánticos del tema
 * (`UI.game.alertBannerCard`).
 *
 * Sin eventos (pointer-events-none, z-10) para no tapar el
 * juego ni interferir con los overlays bloqueantes (z-20).
 */
export function LastSecondsOverlay({ kind }: LastSecondsOverlayProps) {
  const { t } = useLanguage();
  const isSuddenDeath = kind === 'suddenDeath';
  const Icon = ICONS[kind];

  return (
    <div className={UI.game.matchAlertOverlay}>
      <div
        className={`${UI.game.alertBannerCard} ${
          isSuddenDeath ? 'motion-safe:animate-pulse' : ''
        }`}
        role="status"
      >
        <div className={UI.game.overlayTitleRow}>
          <Icon className={UI.game.alertBannerIcon} aria-hidden="true" />
          <p className={UI.game.overlayHeroTitle}>
            {isSuddenDeath
              ? t('app.hud.suddenDeath')
              : t('app.hud.finalSeconds')}
          </p>
        </div>
        {isSuddenDeath && (
          <p className={UI.game.overlayDescription}>
            {t('app.hud.suddenDeathSub')}
          </p>
        )}
      </div>
    </div>
  );
}
