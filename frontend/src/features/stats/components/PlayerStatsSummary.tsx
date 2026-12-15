/** Fetches and renders summary stats for a public player profile. */
import { useEffect, useState } from 'react';
import { fetchUserStats, type UserStats } from '../service/statsService';
import { StatsSummary } from './StatsSummary';

/**
 * Stats totals of any player, for their public profile. The stats are an
 * extra on that page: while they load, or if they fail, nothing is shown.
 */
export function PlayerStatsSummary({ username }: { username: string }) {
  // Keyed by username so another profile never shows stale numbers.
  const [loaded, setLoaded] = useState<{
    username: string;
    stats: UserStats;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchUserStats(username)
      .then((stats) => {
        if (!cancelled) setLoaded({ username, stats });
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [username]);

  if (loaded?.username !== username) {
    return null;
  }

  return <StatsSummary stats={loaded.stats} />;
}
