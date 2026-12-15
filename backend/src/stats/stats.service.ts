/** Queries and aggregates per-user statistics, paginated match history, and global leaderboards. */
import { Injectable, NotFoundException } from '@nestjs/common';
import type { GameMode } from '@prisma/client';
import { STATS_LIMITS } from '@transcendence/shared';
import { PrismaService } from '../database/prisma.service.js';
import { MatchHistoryQueryDto } from './dto/match-history-query.dto.js';

export type MatchPlayerResult = 'WIN' | 'LOSS' | 'DRAW';

export interface UserStats {
  userId: number;
  username: string;
  matches: number;
  wins: number;
  losses: number;
  draws: number;
  kills: number;
  winRate: number;
  xp: number;
}

export interface MatchHistoryPlayer {
  username: string;
  result: MatchPlayerResult;
  kills: number;
  position: number | null;
}

export interface MatchHistoryItem {
  matchId: number;
  gameMode: GameMode;
  mapId: string | null;
  createdAt: Date;
  finishedAt: Date;
  result: MatchPlayerResult;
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
  winRate: number;
}

export interface GlobalStats {
  totalPlayers: number;
  totalMatches: number;
  totalKills: number;
  topMapId: string | null;
  leaderboard: LeaderboardEntry[];
}

interface StatsUser {
  id: number;
  username: string;
  xp: number;
}

interface PlayerResultSource {
  result: MatchPlayerResult | null;
}

// A player without a stored result counts as a loss.
function resolvePlayerResult(player: PlayerResultSource): MatchPlayerResult {
  return player.result ?? 'LOSS';
}

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Fetches a user by ID and computes their aggregated match statistics. */
  async getByUserId(userId: number): Promise<UserStats> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, xp: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.buildStats(user);
  }

  /** Fetches a user by username and computes their aggregated match statistics. */
  async getByUsername(username: string): Promise<UserStats> {
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, xp: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.buildStats(user);
  }

  /** Returns a paginated list of completed matches involving the given user. */
  async getMatches(
    userId: number,
    query: MatchHistoryQueryDto
  ): Promise<MatchHistoryPage> {
    const page = query.page ?? 1;
    const limit = query.limit ?? STATS_LIMITS.matchHistoryPageSize;

    const where = { players: { some: { userId } } };

    const [total, matches] = await Promise.all([
      this.prisma.match.count({ where }),
      this.prisma.match.findMany({
        where,
        orderBy: [{ finishedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          gameMode: true,
          mapId: true,
          createdAt: true,
          finishedAt: true,
          players: {
            orderBy: { position: 'asc' },
            select: {
              userId: true,
              kills: true,
              position: true,
              result: true,
              user: { select: { username: true } },
            },
          },
        },
      }),
    ]);

    return {
      data: matches.map((match) => {
        const own = match.players.find((player) => player.userId === userId);

        const ownResult = own ? resolvePlayerResult(own) : 'LOSS';

        return {
          matchId: match.id,
          gameMode: match.gameMode,
          mapId: match.mapId,
          createdAt: match.createdAt,
          finishedAt: match.finishedAt,
          result: ownResult,
          kills: own?.kills ?? 0,
          position: own?.position ?? null,
          players: match.players.map((player) => {
            const result = resolvePlayerResult(player);

            return {
              username: player.user.username,
              result,
              kills: player.kills,
              position: player.position,
            };
          }),
        };
      }),
      total,
      page,
      limit,
    };
  }

  private async buildStats(user: StatsUser): Promise<UserStats> {
    const players = await this.prisma.matchPlayer.findMany({
      where: { userId: user.id },
      select: {
        kills: true,
        result: true,
      },
    });

    const results = players.map(resolvePlayerResult);

    const matches = results.length;
    const wins = results.filter((result) => result === 'WIN').length;
    const losses = results.filter((result) => result === 'LOSS').length;
    const draws = results.filter((result) => result === 'DRAW').length;

    return {
      userId: user.id,
      username: user.username,
      matches,
      wins,
      losses,
      draws,
      kills: players.reduce((sum, player) => sum + player.kills, 0),
      winRate: matches === 0 ? 0 : Math.round((wins / matches) * 100) / 100,
      xp: user.xp,
    };
  }

  /** Aggregates platform-wide player, match, kill, and map totals alongside the ranked leaderboard. */
  async getGlobalStats(
    limit = STATS_LIMITS.leaderboardLimit
  ): Promise<GlobalStats> {
    const [users, matches, matchPlayers] = await Promise.all([
      this.prisma.user.findMany({
        select: { id: true, username: true, avatarUrl: true, xp: true },
      }),
      this.prisma.match.findMany({ select: { mapId: true } }),
      this.prisma.matchPlayer.findMany({
        select: { userId: true, kills: true, result: true },
      }),
    ]);

    const mapCounts = new Map<string, number>();
    let topMapId: string | null = null;
    let topMapCount = 0;
    for (const { mapId } of matches) {
      if (!mapId) continue;
      const count = (mapCounts.get(mapId) ?? 0) + 1;
      mapCounts.set(mapId, count);
      if (
        count > topMapCount ||
        (count === topMapCount && topMapId !== null && mapId < topMapId)
      ) {
        topMapId = mapId;
        topMapCount = count;
      }
    }

    const byUser = new Map<
      number,
      {
        matches: number;
        wins: number;
        losses: number;
        draws: number;
        kills: number;
      }
    >();
    let totalKills = 0;
    for (const row of matchPlayers) {
      totalKills += row.kills;
      const entry = byUser.get(row.userId) ?? {
        matches: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        kills: 0,
      };
      entry.matches += 1;
      entry.kills += row.kills;
      const res = resolvePlayerResult(row);
      if (res === 'WIN') entry.wins += 1;
      else if (res === 'DRAW') entry.draws += 1;
      else entry.losses += 1;
      byUser.set(row.userId, entry);
    }

    const leaderboard = users
      .flatMap((u) => {
        const t = byUser.get(u.id);
        if (!t?.matches) return [];
        return [
          {
            username: u.username,
            avatarUrl: u.avatarUrl,
            xp: u.xp,
            ...t,
            winRate: Math.round((t.wins / t.matches) * 100) / 100,
          },
        ];
      })
      .sort(
        (a, b) =>
          b.wins - a.wins ||
          b.xp - a.xp ||
          b.kills - a.kills ||
          b.winRate - a.winRate ||
          a.username.localeCompare(b.username)
      )
      .slice(0, limit)
      .map((entry, idx) => ({ rank: idx + 1, ...entry }));

    return {
      totalPlayers: users.length,
      totalMatches: matches.length,
      totalKills,
      topMapId,
      leaderboard,
    };
  }
}
