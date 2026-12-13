/** Stats API client functions and response types for player and global metrics. */
import { STATS_LIMITS } from '@transcendence/shared';
import { apiFetch } from '../../../api/api';

export type MatchResult = 'WIN' | 'LOSS' | 'DRAW';
export type MatchGameMode = 'PUBLIC' | 'PRIVATE' | 'PRACTICE';

export interface UserStats {
  username: string;
  matches: number;
  wins: number;
  losses: number;
  draws: number;
  kills: number;
  winRate: number; // 0..1
  xp: number;
}

export interface MatchHistoryPlayer {
  username: string;
  result: MatchResult;
  kills: number;
  position: number | null;
}

export interface MatchHistoryItem {
  matchId: number;
  gameMode: MatchGameMode;
  mapId: string | null;
  createdAt: string;
  finishedAt: string;
  result: MatchResult;
  kills: number;
  position: number | null;
  players: MatchHistoryPlayer[];
}

export interface MatchHistoryPage {
  data: MatchHistoryItem[];
  total: number;
  page: number;
  limit: number;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  avatarUrl: string | null;
  xp: number;
  matches: number;
  wins: number;
  losses: number;
  draws: number;
  kills: number;
  winRate: number; // 0..1
}

export interface GlobalStats {
  totalPlayers: number;
  totalMatches: number;
  totalKills: number;
  topMapId: string | null;
  leaderboard: LeaderboardEntry[];
}

export const MATCH_HISTORY_PAGE_SIZE = STATS_LIMITS.matchHistoryPageSize;

/** Fetch summary stats for the authenticated user. */
export async function fetchMyStats(): Promise<UserStats> {
  return apiFetch('/users/me/stats', { method: 'GET' });
}

/** Fetch public summary stats for a given username. */
export async function fetchUserStats(username: string): Promise<UserStats> {
  return apiFetch(`/users/${encodeURIComponent(username)}/stats`, {
    method: 'GET',
  });
}

/** Fetch platform-wide totals and leaderboard entries. */
export async function fetchGlobalStats(): Promise<GlobalStats> {
  return apiFetch('/stats/global', { method: 'GET' });
}

/** Fetch a paginated slice of the authenticated user's match history. */
export async function fetchMyMatches(
  page: number,
  limit = MATCH_HISTORY_PAGE_SIZE
): Promise<MatchHistoryPage> {
  return apiFetch(`/users/me/matches?page=${page}&limit=${limit}`, {
    method: 'GET',
  });
}
