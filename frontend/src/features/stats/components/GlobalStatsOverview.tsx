/** Summary grid displaying platform-wide player, match, kill, and map totals. */
import { useLanguage } from '@/locales/useLanguage';
import { UI } from '@/components/layout/layoutStyles';
import { MAP_NAMES } from '@/features/game/map/mapNames';
import type { GlobalStats } from '../service/statsService';

function formatMapName(mapId: string | null): string {
  if (!mapId) return '—';
  return (MAP_NAMES as Record<string, string>)[mapId] ?? mapId;
}

export function GlobalStatsOverview({ stats }: { stats: GlobalStats }) {
  const { t } = useLanguage();

  const items = [
    {
      label: t('app.stats.players') || 'Players',
      value: stats.totalPlayers,
      tone: 'text-secondary',
    },
    {
      label: t('app.stats.matches') || 'Matches',
      value: stats.totalMatches,
      tone: 'text-foreground',
    },
    {
      label: t('app.stats.kills') || 'Kills',
      value: stats.totalKills,
      tone: 'text-primary',
    },
    {
      label: t('app.stats.topMap') || 'Most played map',
      value: formatMapName(stats.topMapId),
      tone: 'text-foreground',
      compact: true,
    },
  ];

  return (
    <dl className={UI.stats.overviewGrid}>
      {items.map((item) => (
        <div key={item.label} className={UI.card.statTile}>
          <dt className={UI.text.statLabel}>{item.label}</dt>
          <dd
            className={`${item.tone} ${
              item.compact
                ? 'font-heading mt-1.5 truncate text-base font-extrabold sm:text-lg'
                : UI.text.statValue
            }`}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
