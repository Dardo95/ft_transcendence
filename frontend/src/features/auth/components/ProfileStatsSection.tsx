/** Shared statistics section rendered inside private and public profile cards. */
import { Link } from 'react-router-dom';
import { Trophy } from 'lucide-react';

import { UI } from '@/components/layout/layoutStyles';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/locales/useLanguage';
import { PlayerStatsSummary } from '@/features/stats/components/PlayerStatsSummary';

interface ProfileStatsSectionProps {
  username: string;
}

export function ProfileStatsSection({ username }: ProfileStatsSectionProps) {
  const { t } = useLanguage();

  return (
    <div className="border-border/80 mt-6 border-t pt-5">
      <div className={UI.row.header}>
        <h3 className={UI.text.sublabel}>
          {t('profile.statistics') || 'Statistics'}
        </h3>
        <Button asChild variant="outline" size="sm" className={UI.btn.tertiary}>
          <Link to="/stats">
            <Trophy
              className={`text-primary ${UI.icon.xs}`}
              aria-hidden="true"
            />
            <span>{t('app.stats.viewFullStats') || 'View full stats'}</span>
          </Link>
        </Button>
      </div>
      <PlayerStatsSummary username={username} />
    </div>
  );
}
