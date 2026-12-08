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

  return (
    <dl className={UI.shell.detailGrid}>
      {items.map((item) => (
        <div key={item.label} className={UI.card.innerPadded}>
          <dt className={UI.text.sublabel}>{item.label}</dt>
          <dd className={`${item.tone} ${UI.text.statValue}`}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
