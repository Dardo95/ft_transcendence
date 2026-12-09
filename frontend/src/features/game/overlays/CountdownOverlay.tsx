import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '@/locales/useLanguage';

import type { CountdownStep } from '../hud/countdown';

interface CountdownOverlayProps {
  step: CountdownStep | null;
}

/**
 * Overlay centrado sobre el tablero para la cuenta atrás inicial
 * (`3 → 2 → 1 → GO!`). Sin eventos (`pointer-events-none`, `z-10`)
 * para no bloquear clics ni tapar `EndScreenOverlay` (`z-20`).
 */
export function CountdownOverlay({ step }: CountdownOverlayProps) {
  const { t } = useLanguage();

  if (step === null) {
    return null;
  }

  const isGo = step === 'GO';
  const label = isGo ? t('app.hud.countdownGo') || 'GO!' : String(step);

  return (
    <div className={UI.game.countdownOverlay} role="status" aria-live="polite">
      <div key={step} className={UI.game.countdownBadge}>
        <span className={isGo ? UI.game.countdownGo : UI.game.countdownNumber}>
          {label}
        </span>
      </div>
    </div>
  );
}
