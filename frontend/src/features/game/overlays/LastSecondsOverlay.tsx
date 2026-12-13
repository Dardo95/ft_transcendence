/**
 * Temporary non-blocking alert banner for final seconds and sudden-death overtime.
 */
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
 * Displays the final-seconds or sudden-death banner over the canvas.
 * Non-interactive (`pointer-events-none`, `z-10`) so it never blocks gameplay or `z-20` overlays.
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
