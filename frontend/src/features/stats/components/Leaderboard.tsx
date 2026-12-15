/** Ranked global leaderboard table with responsive columns and current-user highlight. */
import { Link } from 'react-router-dom';
import { levelFromXp } from '@transcendence/shared';
import { Gamepad2 } from 'lucide-react';
import { useLanguage } from '@/locales/useLanguage';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { Button } from '@/components/ui/button';
import { UI } from '@/components/layout/layoutStyles';
import type { LeaderboardEntry } from '../service/statsService';

const TABLET_UP = 'hidden sm:table-cell';
const DESKTOP_ONLY = 'hidden md:table-cell';

function rankBadgeClass(rank: number): string {
  if (rank === 1) return UI.badge.typePrimary;
  if (rank === 2) return UI.badge.typeSecondary;
  if (rank === 3) return UI.badge.typeAccent;
  return UI.badge.typeMuted;
}

export function Leaderboard({
  entries,
}: {
  entries: readonly LeaderboardEntry[];
}) {
  const { t } = useLanguage();
  const me = useAuthStore((state) => state.user?.username);

  if (entries.length === 0) {
    return (
      <div className={UI.stats.emptyState}>
        <p className={UI.text.small}>
          {t('app.stats.leaderboardEmpty') || 'No ranked players yet.'}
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
    <div className={`mt-4 ${UI.table.wrapper}`}>
      <table className={UI.table.base}>
        <thead className={UI.table.head}>
          <tr>
            <th className={UI.table.cell}>{t('app.stats.rank') || 'Rank'}</th>
            <th className={UI.table.cell}>
              {t('app.stats.player') || 'Player'}
            </th>
            <th className={`${DESKTOP_ONLY} ${UI.table.cell}`}>
              {t('profile.level') || 'Level'}
            </th>
            <th className={`${TABLET_UP} ${UI.table.cellRight}`}>
              {t('app.stats.matches') || 'Matches'}
            </th>
            <th className={UI.table.cellRight}>
              {t('app.stats.wins') || 'Wins'}
            </th>
            <th className={UI.table.cellRight}>
              {t('app.stats.winRate') || 'Win rate'}
            </th>
            <th className={`${DESKTOP_ONLY} ${UI.table.cellRight}`}>
              {t('app.stats.kills') || 'Kills'}
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const isMe = entry.username === me;
            const level = levelFromXp(entry.xp);
            return (
              <tr
                key={entry.username}
                className={`${UI.table.row} ${isMe ? UI.stats.leaderboardRowMe : ''}`}
              >
                <td className={UI.table.cell}>
                  <span
                    className={`${UI.badge.type} ${rankBadgeClass(entry.rank)}`}
                  >
                    #{entry.rank}
                  </span>
                </td>
                <td className={UI.table.cell}>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/profile/${encodeURIComponent(entry.username)}`}
                      className={UI.link.inline}
                    >
                      {entry.username}
                    </Link>
                    {isMe && (
                      <span
                        className={`${UI.badge.type} ${UI.badge.typePrimary}`}
                      >
                        {t('app.stats.you') || 'You'}
                      </span>
                    )}
                  </div>
                </td>
                <td className={`${DESKTOP_ONLY} ${UI.table.cell}`}>
                  <span className="font-semibold">
                    {t('profile.level') || 'Level'} {level}
                  </span>
                  <span className="text-muted-foreground ml-1.5 text-xs">
                    ({entry.xp} {t('profile.totalXp') || 'XP'})
                  </span>
                </td>
                <td className={`${TABLET_UP} ${UI.table.cellRight}`}>
                  {entry.matches}
                </td>
                <td
                  className={`text-success-foreground font-semibold ${UI.table.cellRight}`}
                >
                  {entry.wins}
                </td>
                <td className={UI.table.cellRight}>
                  {Math.round(entry.winRate * 100)}%
                </td>
                <td className={`${DESKTOP_ONLY} ${UI.table.cellRight}`}>
                  {entry.kills}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
