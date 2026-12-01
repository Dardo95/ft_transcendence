import { CrownIcon, ScaleIcon, SkullIcon, type LucideIcon } from 'lucide-react';

import { Button } from '../../../components/ui/button';
import { useLanguage } from '../../../locales/useLanguage';
import type { EndScreenState } from '../endScreen';
import { HUD } from '../hud/hudStyles';

interface EndScreenOverlayProps {
  state: Exclude<EndScreenState, 'playing'>;
  /** Bot que ganó la demo (último en pie): título "Ganó <nombre>". */
  winnerName?: string | null;
  onReturnToLobby: () => void;
  onKeepWatching?: () => void;
  /** En la demo (Rules), reinicia la partida en vez de volver. */
  onRestart?: () => void;
  /** Spectator mode: custom heading override (e.g. winner name or draw). */
  title?: string;
  /** Optional eyebrow label shown above the heading. */
  subtitle?: string;
}

/**
 * Pantalla de fin de partida sobre el canvas:
 * - Muerte: "chau chao adios" con seguir viendo o volver.
 * - Victoria/derrota: resultado y vuelta al lobby; si la demo
 *   la ganó un bot, el título lo nombra ("Ganó <nombre>").
 * - Con `onRestart` (demo): el botón principal reinicia.
 */
export function EndScreenOverlay({
  state,
  winnerName,
  onReturnToLobby,
  onKeepWatching,
  onRestart,
  title: customTitle,
  subtitle,
}: EndScreenOverlayProps) {
  const { t } = useLanguage();

  const defaultTitle =
    winnerName
      ? t('app.endScreen.winnerTitle').replace('{name}', winnerName)
      : state === 'dead'
        ? t('app.endScreen.deadTitle') || 'You are dead'
        : state === 'victory'
          ? t('app.endScreen.victoryTitle') || 'You win'
          : state === 'draw'
            ? t('app.endScreen.drawTitle') || 'Draw'
            : t('app.endScreen.defeatTitle') || 'You lose';
  const title = customTitle ?? defaultTitle;

  const ICONS: Record<Exclude<EndScreenState, 'playing'>, LucideIcon> = {
    dead: SkullIcon,
    victory: CrownIcon,
    defeat: SkullIcon,
    draw: ScaleIcon,
  };
  // Un bot ganando la demo no es "tu derrota": va con corona.
  const Icon = winnerName ? CrownIcon : ICONS[state];

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 bg-zinc-950/85">
      <div className={HUD.surface.alert} role="status">
        {subtitle && <p className={HUD.text.eyebrow}>{subtitle}</p>}
        <div className={HUD.text.alertTitleRow}>
          <Icon className={HUD.icon.alert} aria-hidden="true" />
          <p className={HUD.text.alertTitle}>{title}</p>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Button
          type="button"
          size="lg"
          onClick={onRestart ?? onReturnToLobby}
          className="bg-orange-500 font-black text-white hover:bg-orange-600"
        >
          {onRestart
            ? t('app.endScreen.restart') || 'Restart'
            : t('app.endScreen.returnLobby') || 'Back to lobby'}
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
