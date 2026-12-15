/** In-memory lifecycle manager for active game sessions and their shared simulation loop. */
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';

import { randomUUID } from 'node:crypto';

import type { GameMode, GameSettings } from '@transcendence/shared';

import { MapRegistryService } from '../maps/map-registry.service.js';

import {
  createGameSession,
  type GameSessionPlayerInput,
} from '../engine/game-session.factory.js';

import type { GameSession } from '../engine/game-state.js';

import { GameLoop } from '../engine/game-loop.js';

import type { GameTickResult } from '../engine/game-engine.js';

export interface CreateManagedGameInput {
  mode: GameMode;
  mapId: string;
  players: GameSessionPlayerInput[];
  settings?: GameSettings;
}

export type GameTickListener = (
  session: GameSession,
  result: GameTickResult
) => void;

@Injectable()
export class GameManagerService implements OnModuleInit, OnModuleDestroy {
  private readonly sessions = new Map<string, GameSession>();

  private readonly tickListeners = new Set<GameTickListener>();

  private readonly gameLoop: GameLoop;

  constructor(private readonly mapRegistry: MapRegistryService) {
    this.gameLoop = new GameLoop({
      getSessions: () => this.sessions.values(),

      onTick: (session, result) => {
        this.notifyTickListeners(session, result);

        if (result.outcome?.newlyFinished) {
          this.removeFinishedSession(session.id);
        }
      },

      onError: (error, session) => {
        console.error(`Error in game ${session.id}:`, error);
      },
    });
  }

  onModuleInit(): void {
    this.gameLoop.start();
  }

  onModuleDestroy(): void {
    this.gameLoop.stop();
  }

  /** Creates and registers a new session using server-assigned ID and simulation clock. */
  createSession(input: CreateManagedGameInput): GameSession {
    this.assertPlayersAvailable(input.players);

    const map = this.mapRegistry.getMap(input.mapId);

    const session = createGameSession({
      id: randomUUID(),
      mode: input.mode,
      map,
      players: input.players,
      settings: input.settings,
      nowMs: this.gameLoop.nowMs(),
    });

    if (this.sessions.has(session.id)) {
      throw new Error(`Game session ${session.id} already exists`);
    }

    this.sessions.set(session.id, session);

    return session;
  }

  getSession(gameId: string): GameSession | undefined {
    return this.sessions.get(gameId);
  }

  /** Returns all in-memory sessions that have not yet finished. */
  getActiveSessions(): GameSession[] {
    return [...this.sessions.values()].filter(
      (session) => session.status !== 'FINISHED'
    );
  }

  /**
   * Returns true while the user is alive in an unfinished session.
   * Eliminated or abandoned players are free to join another match immediately.
   * Accepts both numeric Prisma IDs and string engine IDs.
   */
  hasActiveSessionForUser(userId: number | string): boolean {
    return this.getActiveGameIdForUser(userId) !== null;
  }

  /**
   * Returns the user's active game ID, or null if not playing.
   * Presence (`in_game`) relies on in-memory sessions because live matches are not persisted yet.
   */
  getActiveGameIdForUser(userId: number | string): string | null {
    const targetId = String(userId);

    for (const session of this.sessions.values()) {
      if (session.status === 'FINISHED') {
        continue;
      }

      for (const player of session.players.values()) {
        const playerIdentity = player.userId ?? player.id;

        if (player.alive && playerIdentity === targetId) {
          return session.id;
        }
      }
    }

    return null;
  }

  /** Eliminates a human player from an active match; outcome is resolved on the next engine tick. */
  eliminatePlayer(gameId: string, userId: number | string): boolean {
    const session = this.sessions.get(gameId);

    if (!session || session.status === 'FINISHED') {
      return false;
    }

    const expectedUserId = String(userId);
    const player = [...session.players.values()].find(
      (candidate) =>
        !candidate.isBot &&
        (candidate.userId ?? candidate.id) === expectedUserId
    );

    if (!player || !player.alive) {
      return false;
    }

    player.alive = false;
    player.movementInput = {
      up: false,
      down: false,
      left: false,
      right: false,
    };
    player.movementPriorities = [];

    return true;
  }

  getNowMs(): number {
    return this.gameLoop.nowMs();
  }

  isLoopRunning(): boolean {
    return this.gameLoop.isRunning();
  }

  /** Removes a session only after it is FINISHED (persistence and notifications must run first). */
  removeFinishedSession(gameId: string): boolean {
    const session = this.sessions.get(gameId);

    if (!session || session.status !== 'FINISHED') {
      return false;
    }

    return this.sessions.delete(gameId);
  }

  /** Subscribes to engine tick updates and returns an unsubscribe callback. */
  subscribeToTicks(listener: GameTickListener): () => void {
    this.tickListeners.add(listener);

    return () => {
      this.tickListeners.delete(listener);
    };
  }

  private assertPlayersAvailable(players: GameSessionPlayerInput[]): void {
    const incomingIdentities = players.map(
      (player) => player.userId ?? player.id
    );

    for (const session of this.sessions.values()) {
      if (session.status === 'FINISHED') {
        continue;
      }

      for (const currentPlayer of session.players.values()) {
        const currentIdentity = currentPlayer.userId ?? currentPlayer.id;

        if (
          currentPlayer.alive &&
          incomingIdentities.includes(currentIdentity)
        ) {
          // WsException: the client sees this message instead of
          // a generic "Internal server error" (AUTH-B-14).
          throw new WsException(
            `Player ${currentIdentity} already has an active game`
          );
        }
      }
    }
  }

  private notifyTickListeners(
    session: GameSession,
    result: GameTickResult
  ): void {
    for (const listener of this.tickListeners) {
      try {
        listener(session, result);
      } catch (error) {
        // Isolate listener failures so other subscribers still receive tick updates.
        console.error(
          `Error notifying game tick listener for ${session.id}:`,
          error
        );
      }
    }
  }
}
