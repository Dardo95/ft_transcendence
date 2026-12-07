import {
  ClockIcon,
  LogOutIcon,
  MapIcon,
  type LucideIcon,
  Maximize2Icon,
  Minimize2Icon,
  UsersIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from 'lucide-react';

import { Button } from '../../../components/ui/button';
import { useLanguage } from '../../../locales/useLanguage';
import { formatMatchClock, type HudModel } from './hudModel';
import { HUD } from './hudStyles';

interface TopBarStat {
  icon: LucideIcon;
  label: string;
  value: string;
}

interface GameTopBarProps {
  model: HudModel;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleZoom?: () => void;
  zoomMode?: 'game' | 'spectator';
  isZoomedIn?: boolean;
  showMap?: boolean;
  /** Ausente en la demo (Rules): no hay sala de la que salir. */
  onLeave?: () => void;
}

/**
 * Cabecera de la partida sobre el canvas: identidad del juego
 * (modo, dimensiones e id), fila de estadísticas generales
 * (tiempo, supervivientes y mapa), salir de la partida y
 * botón de pantalla completa.
 */
export function GameTopBar({
  model,
  isFullscreen,
  onToggleFullscreen,
  onToggleZoom,
  zoomMode = 'game',
  isZoomedIn = false,
  showMap = true,
  onLeave,
}: GameTopBarProps) {
  const { t } = useLanguage();
  const totalPlayers = (model.local ? 1 : 0) + model.rivals.length;
  const spectatorZoom = zoomMode === 'spectator';
  // Espectadores hacen zoom al seleccionar una tarjeta de jugador, así que
  // su botón es siempre "Zoom out" y deshabilitado hasta que se siga a alguien.
  const zoomLabel =
    spectatorZoom || isZoomedIn
      ? t('app.topbar.zoomOut') || 'Zoom out'
      : t('app.topbar.zoomIn') || 'Zoom in';
  const ZoomIcon = spectatorZoom || isZoomedIn ? ZoomOutIcon : ZoomInIcon;

  const stats: TopBarStat[] = [
    {
      icon: ClockIcon,
      label: model.isOvertime
        ? t('app.topbar.overtime') || 'Overtime'
        : t('app.topbar.time') || 'Time',
      value: formatMatchClock(model),
    },
    {
      icon: UsersIcon,
      label: t('app.topbar.survivors') || 'Survivors',
      value: `${model.playersRemaining}/${totalPlayers}`,
    },
    ...(showMap && model.mapId
      ? [
          {
            icon: MapIcon,
            label: t('app.topbar.map') || 'Map',
            value: model.mapId,
          },
        ]
      : []),
  ];

  return (
    <header className={HUD.surface.topbar}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className={HUD.text.eyebrow}>
            {t('app.topbar.practiceMatch') || 'Practice match'}
          </p>
          <p className={HUD.text.meta}>
            {model.mapWidth} × {model.mapHeight} ·{' '}
            <span className={HUD.text.metaAccent}>{model.gameId}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onToggleZoom && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onToggleZoom}
              aria-pressed={isZoomedIn}
              disabled={spectatorZoom && !isZoomedIn}
              aria-label={zoomLabel}
              title={zoomLabel}
              className={isZoomedIn ? HUD.button.zoomActive : HUD.button.base}
            >
              <ZoomIcon
                className={
                  isZoomedIn ? HUD.icon.topbarActive : HUD.icon.topbarAccent
                }
                aria-hidden="true"
              />
              <span>{zoomLabel}</span>
            </Button>
          )}

          {onLeave && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onLeave}
              aria-label={t('app.topbar.leave') || 'Leave'}
              title={t('app.topbar.leave') || 'Leave'}
              className={HUD.button.base}
            >
              <LogOutIcon
                className={HUD.icon.topbarAccent}
                aria-hidden="true"
              />
              <span>{t('app.topbar.leave') || 'Leave'}</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleFullscreen}
            aria-pressed={isFullscreen}
            aria-label={
              isFullscreen
                ? t('app.topbar.exitFullscreen') || 'Exit fullscreen'
                : t('app.topbar.enterFullscreen') || 'Enter fullscreen'
            }
            title={
              isFullscreen
                ? t('app.topbar.exitFullscreen') || 'Exit fullscreen'
                : t('app.topbar.enterFullscreen') || 'Enter fullscreen'
            }
            className={HUD.button.active}
          >
            {isFullscreen ? (
              <Minimize2Icon
                className={HUD.icon.topbarActive}
                aria-hidden="true"
              />
            ) : (
              <Maximize2Icon
                className={HUD.icon.topbarAccent}
                aria-hidden="true"
              />
            )}
          </Button>
        </div>
      </div>

      <div className={HUD.surface.divider}>
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label}>
            <p className={HUD.text.statLabelIcon}>
              <Icon className={HUD.icon.xs} aria-hidden="true" />
              {label}
            </p>
            <p className={HUD.text.valueTopbar}>{value}</p>
          </div>
        ))}
      </div>
    </header>
  );
}
