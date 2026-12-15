/** Paginated match history table for the signed-in player with mobile cards. */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Loader2,
  TriangleAlert,
} from 'lucide-react';
import { useLanguage } from '@/locales/useLanguage';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { Button } from '@/components/ui/button';
import { UI } from '@/components/layout/layoutStyles';
import { MAP_NAMES } from '@/features/game/map/mapNames';
import {
  fetchMyMatches,
  type MatchGameMode,
  type MatchHistoryPage,
  type MatchResult,
} from '../service/statsService';

type HistoryState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; history: MatchHistoryPage };

const MODE_LABEL_KEYS: Record<MatchGameMode, [string, string]> = {
  PUBLIC: ['app.lobby.modePublicShort', 'PUBLIC'],
  PRIVATE: ['app.lobby.modePrivateShort', 'PRIVATE'],
  PRACTICE: ['app.lobby.modePracticeShort', 'PRACTICE'],
};

const RESULT_STYLES: Record<MatchResult, [string, string, string]> = {
  WIN: ['app.stats.resultWin', 'Win', UI.badge.typeSuccess],
  DRAW: ['app.stats.resultDraw', 'Draw', UI.badge.typeSecondary],
  LOSS: ['app.stats.resultLoss', 'Loss', UI.badge.typeDanger],
};

// Columns shown from tablets up, and the extra ones shown only on desktops.
const TABLET_UP = 'hidden sm:table-cell';
const DESKTOP_ONLY = 'hidden md:table-cell';

function mapName(mapId: string | null): string {
  if (!mapId) return '—';
  return (MAP_NAMES as Record<string, string>)[mapId] ?? mapId;
}

function formatDuration(createdAt: string, finishedAt: string): string {
  const totalSeconds = Math.max(
    0,
    Math.round((Date.parse(finishedAt) - Date.parse(createdAt)) / 1000)
  );
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

interface MatchHistoryProps {
  onTotalChange?: (total: number | null) => void;
}

export function MatchHistory({ onTotalChange }: MatchHistoryProps = {}) {
  const { t, language } = useLanguage();
  const me = useAuthStore((state) => state.user?.username);
  const [page, setPage] = useState(1);
  const [state, setState] = useState<HistoryState>({ status: 'loading' });
  // Bumping this token re-runs the request after a retry.
  const [retryToken, setRetryToken] = useState(0);
  const onTotalChangeRef = useRef(onTotalChange);

  useEffect(() => {
    onTotalChangeRef.current = onTotalChange;
  }, [onTotalChange]);

  useEffect(() => {
    let cancelled = false;

    fetchMyMatches(page)
      .then((history) => {
        if (!cancelled) {
          setState({ status: 'success', history });
          onTotalChangeRef.current?.(history.total);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: 'error' });
          onTotalChangeRef.current?.(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [page, retryToken]);

  const goToPage = (nextPage: number) => {
    setState({ status: 'loading' });
    setPage(nextPage);
  };

  const handleRetry = () => {
    setState({ status: 'loading' });
    setRetryToken((token) => token + 1);
  };

  if (state.status === 'loading') {
    return (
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
    );
  }

  if (state.status === 'error') {
    return (
      <div
        role="alert"
        className={`mt-4 ${UI.feedback.error} flex flex-col items-center gap-3`}
      >
        <div className="flex items-center gap-2 font-semibold">
          <TriangleAlert className={UI.icon.sm} aria-hidden="true" />
          <span>
            {t('app.stats.historyLoadError') ||
              'Could not load your match history'}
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
    );
  }

  const { data, total, limit } = state.history;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (data.length === 0) {
    return (
      <div className={UI.stats.emptyState}>
        <p className={UI.text.small}>
          {t('app.general.statsEmpty') || 'No matches recorded yet.'}
        </p>
        <Button asChild size="sm">
          <Link to="/lobby">
            <Gamepad2 className={UI.icon.xs} aria-hidden="true" />
            <span>{t('app.stats.goToLobby') || 'Go to lobby'}</span>
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className={`mt-4 ${UI.table.wrapper}`}>
        <table className={UI.table.base}>
          <thead className={`hidden sm:table-header-group ${UI.table.head}`}>
            <tr>
              <th className={UI.table.cell}>{t('app.stats.date') || 'Date'}</th>
              <th className={`${DESKTOP_ONLY} ${UI.table.cell}`}>
                {t('app.stats.mode') || 'Mode'}
              </th>
              <th className={`${DESKTOP_ONLY} ${UI.table.cell}`}>
                {t('app.stats.map') || 'Map'}
              </th>
              <th className={`${DESKTOP_ONLY} ${UI.table.cellRight}`}>
                {t('app.stats.duration') || 'Duration'}
              </th>
              <th className={`${TABLET_UP} ${UI.table.cell}`}>
                {t('app.stats.result') || 'Result'}
              </th>
              <th className={`${TABLET_UP} ${UI.table.cellRight}`}>
                {t('app.stats.position') || 'Position'}
              </th>
              <th className={`${TABLET_UP} ${UI.table.cellRight}`}>
                {t('app.stats.kills') || 'Kills'}
              </th>
              <th className={`${TABLET_UP} ${UI.table.cell}`}>
                {t('app.stats.opponents') || 'Opponents'}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((match) => {
              const [modeKey, modeFallback] = MODE_LABEL_KEYS[match.gameMode];
              const [resultKey, resultFallback, resultStyle] =
                RESULT_STYLES[match.result];
              const opponents = match.players.filter(
                (player) => player.username !== me
              );
              const date = new Date(match.finishedAt).toLocaleString(language, {
                dateStyle: 'short',
                timeStyle: 'short',
              });
              const mode = t(modeKey) || modeFallback;
              const map = mapName(match.mapId);
              const duration = formatDuration(
                match.createdAt,
                match.finishedAt
              );
              const position =
                match.position === null ? '—' : `#${match.position}`;
              const resultBadge = (
                <span className={`${UI.badge.type} ${resultStyle}`}>
                  {t(resultKey) || resultFallback}
                </span>
              );
              const opponentLinks =
                opponents.length === 0
                  ? '—'
                  : opponents.map((player, index) => (
                      <span key={player.username}>
                        {index > 0 && ', '}
                        <Link
                          to={`/profile/${encodeURIComponent(player.username)}`}
                          className="text-primary font-semibold hover:underline"
                        >
                          {player.username}
                        </Link>
                      </span>
                    ));

              return (
                <tr key={match.matchId} className={UI.table.row}>
                  <td className={UI.table.cell}>
                    {/* Phones: the whole match as a compact card. */}
                    <div className="sm:hidden">
                      <div className="flex items-center gap-2">
                        {resultBadge}
                        <span className="text-xs">{date}</span>
                      </div>
                      <div className={UI.table.mobileMetaRow}>
                        <span className={UI.table.mobileMetaPill}>{mode}</span>
                        <span className={UI.table.mobileMetaPill}>{map}</span>
                        <span className={UI.table.mobileMetaPill}>
                          {duration}
                        </span>
                        <span className={UI.table.mobileMetaPoints}>
                          {position}
                        </span>
                        <span className={UI.table.mobileMetaPoints}>
                          {match.kills} {t('app.stats.kills') || 'Kills'}
                        </span>
                      </div>
                      <p className="mt-2 text-xs">
                        {t('app.stats.versus') || 'vs'} {opponentLinks}
                      </p>
                    </div>
                    <span className="hidden whitespace-nowrap sm:inline">
                      {date}
                    </span>
                  </td>
                  <td className={`${DESKTOP_ONLY} ${UI.table.cell}`}>{mode}</td>
                  <td className={`${DESKTOP_ONLY} ${UI.table.cell}`}>{map}</td>
                  <td className={`${DESKTOP_ONLY} ${UI.table.cellRight}`}>
                    {duration}
                  </td>
                  <td className={`${TABLET_UP} ${UI.table.cell}`}>
                    {resultBadge}
                  </td>
                  <td className={`${TABLET_UP} ${UI.table.cellRight}`}>
                    {position}
                  </td>
                  <td className={`${TABLET_UP} ${UI.table.cellRight}`}>
                    {match.kills}
                  </td>
                  <td className={`${TABLET_UP} ${UI.table.cell}`}>
                    {opponentLinks}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <nav className="mt-4 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={page <= 1}
            onClick={() => goToPage(page - 1)}
          >
            <ChevronLeft className={UI.icon.sm} aria-hidden="true" />
            {t('app.stats.previous') || 'Previous'}
          </Button>
          <span className={UI.text.small}>
            {(t('app.stats.pageOf') || 'Page {page} of {total}')
              .replace('{page}', String(page))
              .replace('{total}', String(totalPages))}
          </span>
          <Button
            type="button"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => goToPage(page + 1)}
          >
            {t('app.stats.next') || 'Next'}
            <ChevronRight className={UI.icon.sm} aria-hidden="true" />
          </Button>
        </nav>
      )}
    </>
  );
}
