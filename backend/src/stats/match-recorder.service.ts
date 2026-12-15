/** Listens for finished game sessions and persists match results and player XP. */
import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import type { MatchPlayerResult } from '@prisma/client';
import { MATCH_XP as SHARED_MATCH_XP } from '@transcendence/shared';
import { PrismaService } from '../database/prisma.service.js';
import type { GamePlayer, GameSession } from '../game/engine/game-state.js';
import { GameManagerService } from '../game/sessions/game-manager.service.js';

// XP each human player earns when a match is saved (source of truth in shared).
export const MATCH_XP: Record<MatchPlayerResult, number> = SHARED_MATCH_XP;

// Saves every finished game (except PRACTICE) and awards XP.
@Injectable()
export class MatchRecorderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MatchRecorderService.name);
  private unsubscribe?: () => void;

  constructor(
    private readonly prisma: PrismaService,
    private readonly gameManager: GameManagerService
  ) {}

  onModuleInit(): void {
    this.unsubscribe = this.gameManager.subscribeToTicks((session, result) => {
      if (result.outcome?.newlyFinished) {
        void this.record(session);
      }
    });
  }

  onModuleDestroy(): void {
    this.unsubscribe?.();
  }

  // Never throws: a database error must not affect the game.
  async record(session: GameSession): Promise<void> {
    // Practice is against a bot, so it does not count.
    if (session.mode === 'PRACTICE') return;

    const players = [...session.players.values()].filter(
      (player) => !player.isBot && player.userId
    );
    if (players.length === 0) return;

    // The engine clock is monotonic, not wall time: only the duration is used.
    const finishedAt = new Date();
    const durationMs =
      session.startedAtMs !== null && session.finishedAtMs !== null
        ? Math.max(0, session.finishedAtMs - session.startedAtMs)
        : 0;
    const createdAt = new Date(finishedAt.getTime() - durationMs);

    // Survivors have no elimination time: they rank above everyone.
    const fellAt = (player: GamePlayer) =>
      player.eliminatedAtMs ?? Number.POSITIVE_INFINITY;
    const everyone = [...session.players.values()];

    const rows = players.map((player) => {
      // Without a winner, the players who fell in the final tick share a
      // draw; anyone who fell earlier lost.
      const result: MatchPlayerResult =
        player.id === session.winnerId
          ? 'WIN'
          : session.winnerId === null &&
              player.eliminatedAtMs === session.finishedAtMs
            ? 'DRAW'
            : 'LOSS';
      // 1 + players who lasted longer, so players who fell together tie.
      const position =
        1 + everyone.filter((other) => fellAt(other) > fellAt(player)).length;
      return {
        userId: Number(player.userId),
        result,
        position,
        kills: player.kills,
      };
    });

    try {
      // The match and the XP are saved together, or not at all.
      await this.prisma.$transaction([
        this.prisma.match.create({
          data: {
            gameMode: session.mode,
            mapId: session.board.id,
            createdAt,
            finishedAt,
            players: { create: rows },
          },
        }),
        ...rows.map(({ userId, result }) =>
          this.prisma.user.update({
            where: { id: userId },
            data: { xp: { increment: MATCH_XP[result] } },
          })
        ),
      ]);
    } catch (error) {
      this.logger.error(
        `Could not save match ${session.id}`,
        error instanceof Error ? error.stack : String(error)
      );
    }
  }
}
