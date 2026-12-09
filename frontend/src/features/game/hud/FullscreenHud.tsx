import { usePlayerAvatars } from './usePlayerAvatars';
import { useLanguage } from '../../../locales/useLanguage';

import { CircleIcon, CircleOffIcon } from 'lucide-react';
import { UI } from '../../../components/layout/layoutStyles';
import type { PlayerColor } from '../players/types';
import type { HudStatKey } from './hudGate';
import {
  formatMatchClock,
  isStatHighlighted,
  type HudFlash,
  type HudModel,
  type LocalHud,
} from './hudModel';
import {
  assignRosterColors,
  PLAYER_COLOR_CLASSES,
  PLAYER_COLOR_RING_CLASSES,
  PLAYER_COLOR_UNDERLINE_CLASSES,
} from './rosterColors';

import defaultAvatar from '../../../assets/default.jpg';

export interface PlayerPanelStat {
  label: string;
  value: string;
}

export interface PlayerPanelProps {
  name: string;
  alive: boolean;
  isLocal?: boolean;
  color: PlayerColor;
  /** Stats bombas/fuego/velocidad: solo se muestran en el local. */
  local?: LocalHud;
  /** Aviso breve del HUD (solo se pinta en el panel local). */
  flash?: HudFlash | null;
  /** Explicit stats override (used by the spectator scoreboard for all players). */
  stats?: PlayerPanelStat[];
  /** Interactive focus target (used by the spectator scoreboard). */
  onClick?: () => void;
  focused?: boolean;
  ariaLabel?: string;
  /** Stretch to fill grid cells instead of using the fixed fullscreen overlay width. */
  fullWidth?: boolean;
  /** Resolved avatar URL; falls back to the default avatar. */
  avatarUrl?: string | null;
}

/**
 * Tarjeta de jugador del overlay de pantalla completa: fila con
 * los estilos del sidebar de partida (avatar redondo con borde
 * de color, subrayado de color y nombre tachado si está fuera),
 * indicador de vida y, en el local, sus stats.
 *
 * Also reused by the spectator scoreboard with explicit stats and
 * click-to-focus support.
 */
export function PlayerPanel({
  name,
  alive,
  isLocal = false,
  color,
  local,
  flash = null,
  stats,
  onClick,
  focused = false,
  ariaLabel,
  fullWidth = false,
  avatarUrl = null,
}: PlayerPanelProps) {
  const { t } = useLanguage();

  // `key` solo lo producen las stats locales: sirve para el
  // resalte de aviso; las stats explícitas (espectador) no brillan.
  const statEntries: (PlayerPanelStat & { key?: HudStatKey })[] =
    stats ??
    (local
      ? [
          {
            key: 'capacity',
            label: t('app.common.bombs') || 'Bombs',
            value: String(local.availableBombs),
          },
          {
            key: 'blast',
            label: t('app.common.blast') || 'Blast',
            value: String(local.blastRadius),
          },
          {
            key: 'speed',
            label: t('app.common.speed') || 'Speed',
            value: String(Math.round(local.speed)),
          },
        ]
      : []);

  const content = (
    <>
      <div
        className={`flex items-center gap-2.5 border-b-2 pb-2 ${PLAYER_COLOR_UNDERLINE_CLASSES[color]}`}
      >
        <div
          className={`size-9 shrink-0 overflow-hidden rounded-full border-4 ${PLAYER_COLOR_CLASSES[color]}`}
          aria-hidden="true"
        >
          <img
            src={avatarUrl || defaultAvatar}
            alt=""
            className={`${UI.avatar.full} rounded-full`}
          />
        </div>

        <span className="min-w-0 flex-1">
          <span
            className={`${UI.game.playerName} ${alive ? '' : 'line-through'}`}
          >
            {name}
          </span>
          {isLocal && (
            <span className={UI.game.localPlayer}>{t('app.sidebar.you')}</span>
          )}
        </span>

        {alive ? (
          <CircleIcon
            className="fill-success text-success-foreground h-3 w-3 shrink-0"
            aria-label={t('app.hud.alive') || 'Up'}
          />
        ) : (
          <CircleOffIcon
            className="text-muted-foreground h-3.5 w-3.5 shrink-0"
            aria-label={t('app.hud.down') || 'Out'}
          />
        )}
      </div>

      {statEntries.length > 0 && (
        <div className={UI.hud.surface.statGridTight}>
          {statEntries.map(({ key, label, value }) => (
            <div
              key={label}
              className={`${UI.hud.surface.statBoxTight}${
                key !== undefined && isStatHighlighted(flash, key)
                  ? ` ${UI.game.statFlash}`
                  : ''
              }`}
            >
              <p className={UI.hud.text.valueSmall}>{value}</p>
              <p className={UI.hud.text.statLabelCompact}>{label}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );

  const cardSurface = fullWidth
    ? UI.hud.surface.playerCardFluid
    : UI.hud.surface.playerCard;
  const className = `${cardSurface} ${
    alive ? '' : 'opacity-60'
  } ${focused ? `ring-2 ${PLAYER_COLOR_RING_CLASSES[color]}` : ''}`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={focused}
        aria-label={ariaLabel}
        className={`${className} cursor-pointer text-left transition-transform hover:-translate-y-0.5`}
      >
        {content}
      </button>
    );
  }

  return <div className={className}>{content}</div>;
}

/**
 * HUD superpuesto al canvas solo en pantalla completa (el
 * topbar y el sidebar quedan fuera del elemento a pantalla
 * completa). Caja de tiempo centrada arriba con la tipografía
 * del HUD y tarjetas de jugador apiladas en una sola columna
 * a la derecha. Capa sin eventos: no interfiere con el juego
 * y la salida es con Escape.
 */
export function FullscreenHud({
  model,
  flash = null,
  showAllStats = false,
  demo = false,
}: {
  model: HudModel;
  flash?: HudFlash | null;
  /** Spectator fullscreen: display power-up stats on every player card. */
  showAllStats?: boolean;
  /** Rules demo: no avatar requests, default avatars only. */
  demo?: boolean;
}) {
  const { t } = useLanguage();

  const roster = assignRosterColors(
    showAllStats || !model.local
      ? model.players.map((player) => ({
          id: player.id,
          name: player.name,
          color: player.color,
          alive: player.alive,
          isBot: player.isBot,
          isLocal: model.local?.id === player.id,
          playerHud: player,
        }))
      : [
          {
            id: model.local.id,
            name: model.local.name,
            color: model.local.color,
            alive: model.local.alive,
            isBot: model.local.isBot,
            isLocal: true,
            playerHud: model.local,
          },
          ...model.rivals.map((rival) => ({
            id: rival.id,
            name: rival.name,
            color: rival.color,
            alive: rival.alive,
            isBot: rival.isBot,
            isLocal: false,
            playerHud: undefined,
          })),
        ]
  );

  const avatars = usePlayerAvatars(roster, demo);

  const renderPanel = (entry: (typeof roster)[number]) => (
    <PlayerPanel
      key={entry.id}
      name={entry.name}
      alive={entry.alive}
      isLocal={entry.isLocal}
      color={entry.color}
      local={showAllStats || entry.isLocal ? entry.playerHud : undefined}
      flash={entry.isLocal ? flash : null}
      avatarUrl={avatars[entry.id]}
    />
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* Caja de tiempo centrada arriba, con el chasis y la
          tipografía del resto del HUD. */}
      <div
        className={`${UI.hud.surface.timerBox} absolute top-3 left-1/2 -translate-x-1/2`}
        role="timer"
        aria-label={
          model.isOvertime ? t('app.topbar.overtime') : t('app.topbar.time')
        }
      >
        <p className={UI.hud.text.valueTimer}>{formatMatchClock(model)}</p>
      </div>

      {/* Single column on the right: up to four compact player cards. */}
      <div className="absolute top-1/2 right-3 flex -translate-y-1/2 flex-col gap-2">
        {roster.map(renderPanel)}
      </div>
    </div>
  );
}
