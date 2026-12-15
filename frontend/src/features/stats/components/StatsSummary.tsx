/** Player stats tile grid and proportional win/draw/loss breakdown bar. */
import { useLanguage } from '@/locales/useLanguage';
import { UI } from '@/components/layout/layoutStyles';
import type { UserStats } from '../service/statsService';

export function StatsSummary({ stats }: { stats: UserStats }) {
  const { t } = useLanguage();

  const items = [
    {
      label: t('app.stats.matches') || 'Matches',
      value: stats.matches,
      tone: 'text-foreground',
    },
    {
      label: t('app.stats.wins') || 'Wins',
      value: stats.wins,
      tone: 'text-success-foreground',
    },
    {
      label: t('app.stats.losses') || 'Losses',
      value: stats.losses,
      tone: 'text-destructive-foreground',
    },
    {
      label: t('app.stats.draws') || 'Draws',
      value: stats.draws,
      tone: 'text-secondary',
    },
    {
      label: t('app.stats.winRate') || 'Win rate',
      value: `${Math.round(stats.winRate * 100)}%`,
      tone: 'text-foreground',
    },
    {
      label: t('app.stats.kills') || 'Kills',
      value: stats.kills,
      tone: 'text-foreground',
    },
  ];

  const winLabel = t('app.stats.wins') || 'Wins';
  const drawLabel = t('app.stats.draws') || 'Draws';
  const lossLabel = t('app.stats.losses') || 'Losses';

  return (
    <>
      <dl className={UI.shell.statsGrid}>
        {items.map((item) => (
          <div key={item.label} className={UI.card.statTile}>
            <dt className={UI.text.statLabel}>{item.label}</dt>
            <dd className={`${item.tone} ${UI.text.statValue}`}>
              {item.value}
            </dd>
          </div>
        ))}
      </dl>

      {stats.matches > 0 && (
        <div
          className={UI.stats.breakdownTrack}
          role="img"
          aria-label={`${stats.wins} ${winLabel}, ${stats.draws} ${drawLabel}, ${stats.losses} ${lossLabel}`}
        >
          {stats.wins > 0 && (
            <div
              className={UI.stats.breakdownWin}
              style={{ width: `${(stats.wins / stats.matches) * 100}%` }}
            />
          )}
          {stats.draws > 0 && (
            <div
              className={UI.stats.breakdownDraw}
              style={{ width: `${(stats.draws / stats.matches) * 100}%` }}
            />
          )}
          {stats.losses > 0 && (
            <div
              className={UI.stats.breakdownLoss}
              style={{ width: `${(stats.losses / stats.matches) * 100}%` }}
            />
          )}
        </div>
      )}
    </>
  );
}
