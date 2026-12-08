import { useEffect, useState } from 'react';
import { Loader2, TriangleAlert } from 'lucide-react';
import { useLanguage } from '../locales/useLanguage';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { LevelProgress } from '../features/auth/components/LevelProgress';
import { StatsSummary } from '../features/stats/components/StatsSummary';
import {
  fetchMyStats,
  type UserStats,
} from '../features/stats/service/statsService';

type StatsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; stats: UserStats };

export function StatsPage() {
  const { t } = useLanguage();
  const [state, setState] = useState<StatsState>({ status: 'loading' });
  // Bumping this token re-runs the request after a retry.
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetchMyStats()
      .then((stats) => {
        if (!cancelled) setState({ status: 'success', stats });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });

    return () => {
      cancelled = true;
    };
  }, [retryToken]);

  const handleRetry = () => {
    setState({ status: 'loading' });
    setRetryToken((token) => token + 1);
  };

  return (
    <div className={UI.shell.page}>
      <div className={UI.shell.container}>
        <Card className={UI.card.header}>
          <h1 className={UI.text.pageTitle}>
            {t('app.general.stats') || 'Game Statistics'}
          </h1>
          <p className={UI.text.pageSubtitle}>
            {t('app.general.statsSubtitle') ||
              'Track your matches, results and progression over time.'}
          </p>
          {state.status === 'success' && (
            <div className={`mt-5 text-left ${UI.card.innerPadded}`}>
              <LevelProgress xp={state.stats.xp} />
            </div>
          )}
        </Card>

        <Card className={UI.card.section}>
          <h2 className={UI.text.sectionTitle}>
            {t('app.stats.summary') || 'Summary'}
          </h2>

          {state.status === 'loading' && (
            <div
              role="status"
              aria-live="polite"
              aria-busy="true"
              className="mt-4 flex flex-col items-center justify-center gap-3"
            >
              <Loader2
                className={`text-primary ${UI.icon.lg} ${UI.icon.spinner}`}
                aria-hidden="true"
              />
              <p className={UI.text.small}>
                {t('app.stats.loading') || 'Loading statistics...'}
              </p>
            </div>
          )}

          {state.status === 'error' && (
            <div
              role="alert"
              className={`mt-4 ${UI.feedback.error} flex flex-col items-center gap-3`}
            >
              <div className="flex items-center gap-2 font-semibold">
                <TriangleAlert className={UI.icon.sm} aria-hidden="true" />
                <span>
                  {t('app.stats.loadErrorTitle') ||
                    'Could not load your statistics'}
                </span>
              </div>
              <p>
                {t('app.stats.loadError') ||
                  'We could not reach the server. Please try again.'}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={handleRetry}
                className={UI.btn.tertiary}
              >
                {t('app.common.retry') || 'Retry'}
              </Button>
            </div>
          )}

          {state.status === 'success' && <StatsSummary stats={state.stats} />}
        </Card>

        <Card className={UI.card.section}>
          <h2 className={UI.text.sectionTitle}>
            {t('app.general.matchHistory') || 'Match history'}
          </h2>

          <div
            className={`text-muted-foreground mt-4 text-xs ${UI.card.innerPadded}`}
          >
            {t('app.general.statsEmpty') || 'No matches recorded yet.'}
          </div>

          <div className={`mt-4 ${UI.table.wrapper}`}>
            <table className={UI.table.base}>
              <thead className={UI.table.head}>
                <tr>
                  <th className={UI.table.cell}>
                    {t('app.general.match') || 'Match'}
                  </th>
                  <th className={UI.table.cell}>
                    {t('app.general.result') || 'Result'}
                  </th>
                  <th className={UI.table.cellRight}>
                    {t('app.general.date') || 'Date'}
                  </th>
                </tr>
              </thead>
              <tbody className="text-muted-foreground">
                <tr className={UI.table.row}>
                  <td colSpan={3} className="px-4 py-8 text-center text-sm">
                    {t('app.general.underConstruction') ||
                      'Under construction.'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
