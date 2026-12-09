import { InfoIcon } from 'lucide-react';

import bombUrl from '../../../assets/sprites/bomb_pressure_cooker.png';
import destructibleTileUrl from '../../../assets/sprites/crate_wood.png';
import powerUpBombUrl from '../../../assets/sprites/powerup_extrabomb.png';
import powerUpRangeUrl from '../../../assets/sprites/powerup_range.png';
import powerUpSpeedUrl from '../../../assets/sprites/powerup_speed.png';
import indestructibleTileUrl from '../../../assets/sprites/tile_table.png';
import { useLanguage } from '../../../locales/useLanguage';
import { UI } from '../../../components/layout/layoutStyles';

interface LegendItem {
  src: string;
  label: string;
}

interface GsbLegendProps {
  gridLayout: boolean;
}

export function GsbLegend({ gridLayout }: GsbLegendProps) {
  const { t } = useLanguage();

  const legend: LegendItem[] = [
    { src: indestructibleTileUrl, label: t('app.legend.wall') },
    { src: destructibleTileUrl, label: t('app.legend.crate') },
    { src: bombUrl, label: t('app.legend.bomb') },
    { src: powerUpSpeedUrl, label: t('app.legend.powerUpSpeed') },
    { src: powerUpRangeUrl, label: t('app.legend.powerUpRange') },
    { src: powerUpBombUrl, label: t('app.legend.powerUpBomb') },
  ];

  return (
    <section
      className={gridLayout ? UI.game.sidebarGridPanel : UI.game.sidebarPanel}
    >
      {/* Leyenda del tablero */}
      <h2
        className={
          gridLayout ? UI.game.sidebarGridHeading : UI.game.sidebarHeading
        }
      >
        <InfoIcon
          className={`${gridLayout ? 'h-3 w-3 shrink-0' : UI.icon.sm} text-primary`}
          aria-hidden="true"
        />
        {t('app.legend.title')}
      </h2>

      <ul className="mt-2 flex flex-col gap-1.5">
        {legend.map(({ src, label }) => (
          <li
            key={label}
            className={
              gridLayout ? UI.game.sidebarGridLegendItem : UI.game.legendItem
            }
          >
            <img
              src={src}
              alt=""
              aria-hidden="true"
              className={
                gridLayout ? UI.game.sidebarGridLegendIcon : UI.game.legendIcon
              }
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
    </section>
  );
}
