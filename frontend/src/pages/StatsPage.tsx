/** Statistics page combining global arena metrics, leaderboard, and personal match history. */
import { useEffect, useState } from 'react';
import { Globe, History, Loader2, TriangleAlert, Trophy } from 'lucide-react';
import { useLanguage } from '../locales/useLanguage';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import { GlobalStatsOverview } from '../features/stats/components/GlobalStatsOverview';
import { Leaderboard } from '../features/stats/components/Leaderboard';
import { MatchHistory } from '../features/stats/components/MatchHistory';
import {
  fetchGlobalStats,
  type GlobalStats,
} from '../features/stats/service/statsService';

type GlobalStatsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; stats: GlobalStats };

export function StatsPage() {
  const { t } = useLanguage();
  const [state, setState] = useState<GlobalStatsState>({ status: 'loading' });
  const [historyTotal, setHistoryTotal] = useState<number | null>(null);
  // Bumping this token re-runs the request after a retry.
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetchGlobalStats()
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
      <div className={UI.shell.containerMedium}>
        {/* Page header card */}
        <Card className={UI.card.header}>
          <div className={UI.badge.header}>
            <Trophy className={UI.icon.xs} aria-hidden="true" />
            <span>{t('app.stats.badge') || 'ARENA STATS'}</span>
          </div>

          <h1 className={UI.text.pageTitle}>
            {t('app.general.stats') || 'Game Statistics'}
          </h1>
          <p className={UI.text.pageSubtitle}>
            {t('app.general.statsSubtitle') ||
              'Explore global arena metrics, the player leaderboard and your match history.'}
          </p>
        </Card>

        {/* Global arena overview */}
        <Card className={UI.card.section}>
          <div className={UI.row.header}>
            <h2 className={UI.text.friendTitleProfile}>
              <Globe
                className={`text-secondary ${UI.icon.sm}`}
                aria-hidden="true"
              />
              <span>{t('app.stats.globalOverview') || 'Arena overview'}</span>
            </h2>
            {state.status === 'success' && (
              <span className={UI.badge.pillSecondary}>
                {state.stats.totalMatches} {t('app.stats.matches') || 'Matches'}
              </span>
            )}
          </div>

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
                  {t('app.stats.loadErrorTitle') || 'Could not load statistics'}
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

          {state.status === 'success' && (
            <GlobalStatsOverview stats={state.stats} />
          )}
        </Card>

        {/* Player leaderboard */}
        {state.status === 'success' && (
          <Card className={UI.card.section}>
            <div className={UI.row.header}>
              <h2 className={UI.text.friendTitleProfile}>
                <Trophy
                  className={`text-primary ${UI.icon.sm}`}
                  aria-hidden="true"
                />
                <span>{t('app.stats.leaderboard') || 'Leaderboard'}</span>
              </h2>
              {state.stats.leaderboard.length > 0 && (
                <span className={UI.badge.pill}>
                  Top {state.stats.leaderboard.length}
                </span>
              )}
            </div>
            <Leaderboard entries={state.stats.leaderboard} />
          </Card>
        )}

        {/* Personal match history */}
        <Card className={UI.card.section}>
          <div className={UI.row.header}>
            <h2 className={UI.text.friendTitleProfile}>
              <History
                className={`text-secondary ${UI.icon.sm}`}
                aria-hidden="true"
              />
              <span>{t('app.general.matchHistory') || 'Match history'}</span>
            </h2>
            {historyTotal !== null && (
              <span className={UI.badge.pillSecondary}>
                {historyTotal} {t('app.stats.matches') || 'Matches'}
              </span>
            )}
          </div>
          <MatchHistory onTotalChange={setHistoryTotal} />
        </Card>
      </div>
    </div>
  );
}
