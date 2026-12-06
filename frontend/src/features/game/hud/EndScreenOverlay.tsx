import { CrownIcon, ScaleIcon, SkullIcon, type LucideIcon } from 'lucide-react';

import { Button } from '../../../components/ui/button';
import { useLanguage } from '../../../locales/useLanguage';
import type { EndScreenState } from './endScreen';
import { HUD } from './hudStyles';

interface EndScreenOverlayProps {
  state: Exclude<EndScreenState, 'playing'>;
  /** Ganador cuando gana otro jugador o bot (o en modo espectador). */
  winnerName?: string | null;
  onReturnToLobby: () => void;
  onKeepWatching?: () => void;
  /** En la demo (Rules), reinicia la partida en vez de volver. */
  onRestart?: () => void;
  /** Optional eyebrow label shown above the heading (e.g. spectator mode). */
  subtitle?: string;
}

/**
 * Pantalla de fin de partida unificada sobre el canvas para partida
 * real, demo y espectador:
 * - Victoria local: "¡Ganaste!" / "You win".
 * - Ganador rival o bot: "Ganó <nombre>" con subtítulo de derrota
 *   si eras jugador (o subtítulo neutral en espectador).
 * - Empate: "Empate" / "Draw".
 * - Muerte en curso: "Has muerto" con seguir viendo o volver.
 */
export function EndScreenOverlay({
  state,
  winnerName,
  onReturnToLobby,
  onKeepWatching,
  onRestart,
  subtitle,
}: EndScreenOverlayProps) {
  const { t } = useLanguage();

  const resolvedTitle = winnerName
    ? (t('app.endScreen.winnerTitle') || '{name} wins').replace(
        '{name}',
        winnerName
      )
    : state === 'dead'
      ? t('app.endScreen.deadTitle') || 'You are dead'
      : state === 'victory'
        ? t('app.endScreen.victoryTitle') || 'You win'
        : state === 'draw'
          ? t('app.endScreen.drawTitle') || 'Draw'
          : t('app.endScreen.defeatTitle') || 'You lose';

  const resolvedSubtitle =
    subtitle ??
    (state === 'defeat' && winnerName
      ? t('app.endScreen.defeatTitle') || 'You lose'
      : undefined);

  const ICONS: Record<Exclude<EndScreenState, 'playing'>, LucideIcon> = {
    dead: SkullIcon,
    victory: CrownIcon,
    defeat: SkullIcon,
    draw: ScaleIcon,
  };
  const Icon = winnerName ? CrownIcon : ICONS[state];

  return (
    <div className="bg-overlay absolute inset-0 z-20 flex flex-col items-center justify-center gap-5">
      <div className={HUD.surface.alert} role="status">
        {resolvedSubtitle && (
          <p className={HUD.text.eyebrow}>{resolvedSubtitle}</p>
        )}
        <div className={HUD.text.alertTitleRow}>
          <Icon className={HUD.icon.alert} aria-hidden="true" />
          <p className={HUD.text.alertTitle}>{resolvedTitle}</p>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Button
          type="button"
          size="lg"
          onClick={onRestart ?? onReturnToLobby}
          className="font-black"
        >
          {onRestart
            ? t('app.endScreen.restart') || 'Restart'
            : t('app.common.backToLobby') || 'Back to lobby'}
        </Button>

        {state === 'dead' && onKeepWatching && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onKeepWatching}
          >
            {t('app.endScreen.keepWatching') || 'Keep watching'}
          </Button>
        )}
      </div>
    </div>
  );
}
