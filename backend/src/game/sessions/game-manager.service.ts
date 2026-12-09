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

  /**
   * Crea y registra una sesión nueva.
   *
   * El identificador y el momento de creación los
   * determina el servidor.
   */
  createSession(input: CreateManagedGameInput): GameSession {
    this.assertPlayersAvailable(input.players);

    // Resolver el mapa mediante su identificador.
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

  getActiveSessions(): GameSession[] {
    return [...this.sessions.values()].filter(
      (session) => session.status !== 'FINISHED'
    );
  }

  /**
   * Indica si un usuario sigue vivo en una sesión no finalizada.
   * Los jugadores eliminados o que han abandonado quedan libres para
   * solicitar otra partida aunque la sesión anterior siga activa.
   * Acepta IDs numéricos (identidad de Prisma) y cadenas
   * para mantener compatible el motor con sus identificadores.
   */
  hasActiveSessionForUser(userId: number | string): boolean {
    return this.getActiveGameIdForUser(userId) !== null;
  }

  /**
   * Devuelve el id de la partida activa del usuario, o `null` si no está
   * jugando. La presencia `in_game` se basa en las sesiones en memoria
   * porque las partidas vivas todavía no se persisten como `Match`.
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

  /**
   * Elimina a un jugador humano de una partida activa. La comprobación
   * del resultado se realiza en el siguiente tick del motor.
   */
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

  /**
   * Solo elimina partidas que ya han terminado.
   *
   * La persistencia y notificación del resultado deberán
   * procesarse antes de retirar una sesión.
   */
  removeFinishedSession(gameId: string): boolean {
    const session = this.sessions.get(gameId);

    if (!session || session.status !== 'FINISHED') {
      return false;
    }

    return this.sessions.delete(gameId);
  }

  /**
   * Permite que otros servicios reciban las actualizaciones
   * del motor. Devuelve una función para cancelar la suscripción.
   */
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
        // Un consumidor defectuoso no debe impedir
        // que el resto reciba la actualización.
        console.error(
          `Error notifying game tick listener for ${session.id}:`,
          error
        );
      }
    }
  }
}
