/**
 * Centered non-blocking overlay for the initial match countdown (3 -> 2 -> 1 -> GO!).
 */
import { UI } from '@/components/layout/layoutStyles';
import { useLanguage } from '@/locales/useLanguage';

import type { CountdownStep } from './countdown';

interface CountdownOverlayProps {
  step: CountdownStep | null;
}

/**
 * Renders the centered countdown step (`3`, `2`, `1`, or `GO!`).
 * Uses `pointer-events-none` and `z-10` so it never blocks clicks or `EndScreenOverlay` (`z-20`).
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
