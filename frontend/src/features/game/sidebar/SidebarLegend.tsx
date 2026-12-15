/**
 * Sidebar legend panel showing board elements, power-ups, and controls.
 */
import { InfoIcon, Keyboard, Zap } from 'lucide-react';

import bombUrl from '../../../assets/sprites/bomb_pressure_cooker.png';
import destructibleTileUrl from '../../../assets/sprites/crate_wood.png';
import powerUpBombUrl from '../../../assets/sprites/powerup_extrabomb.png';
import powerUpRangeUrl from '../../../assets/sprites/powerup_range.png';
import powerUpSpeedUrl from '../../../assets/sprites/powerup_speed.png';
import indestructibleTileUrl from '../../../assets/sprites/tile_table.png';
import wallTileUrl from '../../../assets/sprites/tile_wall.png';
import { useLanguage } from '../../../locales/useLanguage';
import { UI } from '../../../components/layout/layoutStyles';

interface LegendItem {
  src: string;
  label: string;
}

interface SidebarLegendProps {
  gridLayout: boolean;
  responsive?: boolean;
  demo?: boolean;
}

/** Renders the board items, power-ups, and responsive controls legend. */
export function SidebarLegend({
  gridLayout,
  responsive = false,
  demo = false,
}: SidebarLegendProps) {
  const { t } = useLanguage();

  const boardItems: LegendItem[] = [
    { src: wallTileUrl, label: t('app.legend.wall') },
    { src: indestructibleTileUrl, label: t('app.legend.table') },
    { src: destructibleTileUrl, label: t('app.legend.crate') },
    { src: bombUrl, label: t('app.legend.bomb') },
  ];

  const powerUpItems: LegendItem[] = [
    { src: powerUpSpeedUrl, label: t('app.legend.powerUpSpeed') },
    { src: powerUpRangeUrl, label: t('app.legend.powerUpRange') },
    { src: powerUpBombUrl, label: t('app.legend.powerUpBomb') },
  ];

  const headingClass = responsive
    ? UI.game.sidebarResponsiveHeading
    : gridLayout
      ? UI.game.sidebarGridHeading
      : UI.game.sidebarHeading;

  const headingIconSize = responsive
    ? 'h-3 w-3 shrink-0 lg:size-4'
    : gridLayout
      ? 'h-3 w-3 shrink-0'
      : UI.icon.sm;

  const itemClass = responsive
    ? UI.game.sidebarResponsiveLegendItem
    : gridLayout
      ? UI.game.sidebarGridLegendItem
      : UI.game.legendItem;

  const iconClass = responsive
    ? UI.game.sidebarResponsiveLegendIcon
    : gridLayout
      ? UI.game.sidebarGridLegendIcon
      : UI.game.legendIcon;

  const renderList = (items: readonly LegendItem[], spread = false) => (
    <ul
      className={`mt-2 flex flex-col gap-1.5 lg:mt-2.5 lg:gap-2${spread ? 'flex-1 justify-between' : ''}`}
    >
      {items.map(({ src, label }) => (
        <li key={label} className={itemClass}>
          <img
            src={src}
            alt=""
            aria-hidden="true"
            className={iconClass}
            style={{ imageRendering: 'pixelated' }}
          />
          <span
            className={
              gridLayout ? `${UI.text.body} min-w-0 truncate` : UI.text.body
            }
          >
            {label}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <section
      className={
        responsive
          ? UI.game.sidebarResponsiveLegendPanel
          : gridLayout
            ? UI.game.sidebarGridPanel
            : UI.game.sidebarPanel
      }
    >
      <h2 className={headingClass}>
        <InfoIcon
          className={`${headingIconSize} text-primary`}
          aria-hidden="true"
        />
        {t('app.legend.title')}
      </h2>
      {renderList(boardItems, demo)}

      {/* Power-ups are omitted in demo mode because RulesPage displays them above. */}
      {!demo && (
        <div className="border-border/80 mt-2.5 border-t pt-2.5 lg:mt-3 lg:pt-3">
          <h3 className={headingClass}>
            <Zap
              className={`${headingIconSize} text-primary`}
              aria-hidden="true"
            />
            {t('app.legend.powerUps') || 'Power-ups'}
          </h3>
          {renderList(powerUpItems)}
        </div>
      )}

      {responsive && (
        <div className={UI.game.sidebarControlsBlock}>
          <h3 className={UI.game.sidebarHeading}>
            <Keyboard
              className={`${UI.icon.sm} text-secondary`}
              aria-hidden="true"
            />
            {t('app.aboutGame.controlsTitle') || 'Controls'}
          </h3>
          <div className="mt-2 space-y-1.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-muted-foreground">
                {t('app.aboutGame.movementTitle') || 'Movement'}
              </span>
              <span className="flex flex-wrap items-center justify-end gap-1">
                <kbd className={UI.game.sidebarKeycap}>WASD</kbd>
                <kbd className={UI.game.sidebarKeycap}>↑←↓→</kbd>
                <kbd className={UI.game.sidebarKeycap}>
                  {t('app.aboutGame.tapMove') || 'Click tile'}
                </kbd>
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-muted-foreground">
                {t('app.aboutGame.placeBomb') || 'Place bomb'}
              </span>
              <span className="flex flex-wrap items-center justify-end gap-1">
                <kbd className={UI.game.sidebarKeycap}>
                  {t('app.aboutGame.controlsSpace') || 'SPACE'}
                </kbd>
                <kbd className={UI.game.sidebarKeycap}>
                  {t('app.aboutGame.tapBomb') || 'Click player'}
                </kbd>
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
