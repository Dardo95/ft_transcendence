import { useLanguage } from '../../../locales/useLanguage';
import { UI } from '../../../components/layout/layoutStyles';
import type { HudStatKey } from './hudGate';
import { isStatHighlighted, type HudFlash, type LocalHud } from './hudModel';

interface StatBox {
  key: HudStatKey;
  label: string;
  value: string;
}

interface GsbStatsProps {
  local: LocalHud;
  flash: HudFlash | null;
  gridLayout: boolean;
}

export function GsbStats({ local, flash, gridLayout }: GsbStatsProps) {
  const { t } = useLanguage();

  const stats: StatBox[] = [
    {
      key: 'capacity',
      label: t('app.sidebar.bombs'),
      value: String(local.availableBombs),
    },
    {
      key: 'blast',
      label: t('app.sidebar.blast'),
      value: String(local.blastRadius),
    },
    {
      key: 'speed',
      label: t('app.sidebar.speed'),
      value: String(Math.round(local.speed)),
    },
  ];

  return (
    <section
      className={gridLayout ? UI.game.sidebarGridPanel : UI.game.sidebarPanel}
    >
      {/* Estadísticas del jugador local */}
      <h2
        className={gridLayout ? UI.game.sidebarGridHeading : UI.text.sublabel}
      >
        {t('app.sidebar.yourStats')}
      </h2>

      <div
        className={gridLayout ? UI.game.sidebarGridStats : UI.game.statsGrid}
      >
        {stats.map(({ key, label, value }) => (
          <div
            key={label}
            className={`${
              gridLayout ? UI.game.sidebarGridStatCard : UI.game.statCard
            }${isStatHighlighted(flash, key) ? ` ${UI.game.statFlash}` : ''}`}
          >
            <p
              className={
                gridLayout ? UI.game.sidebarGridStatValue : UI.game.statValue
              }
            >
              {value}
            </p>
            <p
              className={
                gridLayout ? UI.game.sidebarGridStatLabel : UI.game.statLabel
              }
            >
              {label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
