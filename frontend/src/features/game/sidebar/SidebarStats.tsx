/**
 * Sidebar panel displaying local player bomb, blast, and speed stats.
 */
import { useLanguage } from '../../../locales/useLanguage';
import { UI } from '../../../components/layout/layoutStyles';
import type { HudStatKey } from '../hud/hudGate';
import {
  isStatHighlighted,
  type HudFlash,
  type LocalHud,
} from '../hud/hudModel';

interface StatBox {
  key: HudStatKey;
  label: string;
  value: string;
}

interface SidebarStatsProps {
  local: LocalHud;
  flash: HudFlash | null;
  gridLayout: boolean;
  responsive?: boolean;
}

/** Renders the local player's live stats with flash highlights on changes. */
export function SidebarStats({
  local,
  flash,
  gridLayout,
  responsive = false,
}: SidebarStatsProps) {
  const { t } = useLanguage();

  const stats: StatBox[] = [
    {
      key: 'capacity',
      label: t('app.common.bombs'),
      value: String(local.availableBombs),
    },
    {
      key: 'blast',
      label: t('app.common.blast'),
      value: String(local.blastRadius),
    },
    {
      key: 'speed',
      label: t('app.common.speed'),
      value: String(Math.round(local.speed)),
    },
  ];

  return (
    <section
      className={
        responsive
          ? UI.game.sidebarResponsivePanel
          : gridLayout
            ? UI.game.sidebarGridPanel
            : UI.game.sidebarPanel
      }
    >
      <h2
        className={
          responsive
            ? UI.game.sidebarResponsiveHeading
            : gridLayout
              ? UI.game.sidebarGridHeading
              : UI.text.sublabel
        }
      >
        {t('app.sidebar.yourStats')}
      </h2>

      <div
        className={
          responsive
            ? UI.game.sidebarResponsiveStats
            : gridLayout
              ? UI.game.sidebarGridStats
              : UI.game.statsGrid
        }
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
                responsive
                  ? UI.game.sidebarResponsiveStatValue
                  : gridLayout
                    ? UI.game.sidebarGridStatValue
                    : UI.game.statValue
              }
            >
              {value}
            </p>
            <p
              className={
                responsive
                  ? UI.game.sidebarResponsiveStatLabel
                  : gridLayout
                    ? UI.game.sidebarGridStatLabel
                    : UI.game.statLabel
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
