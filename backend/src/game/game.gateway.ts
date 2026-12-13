/** WebSocket gateway handling /game matchmaking, session joins, player inputs, and state broadcasts. */
import {
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
  UseFilters,
} from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import {
  tilesPerSecondToSpeedLevel,
  type GameSnapshot,
  type MatchmakingRequest,
  type MovementDirection,
  type MovementInput,
  type MovementPriorityInput,
  TIMING_DEFAULTS,
} from '@transcendence/shared';
import { randomUUID } from 'node:crypto';
import type { Namespace, Socket } from 'socket.io';

import { WsJwtAuthService, type WsUser } from '../auth/ws-jwt-auth.service.js';
import { ChatGateway } from '../chat/chat.gateway.js';
import { WsExceptionsFilter } from '../common/filters/ws-exception.filter.js';
import { websocketOptions } from '../realtime/websocket-options.js';

import { GAME_DEFAULTS } from './config/game-defaults.js';
import { placeBomb } from './engine/bomb-system.js';
import type { GameTickResult } from './engine/game-engine.js';
import type { GameSession } from './engine/game-state.js';
import { setPlayerMovementInput } from './engine/movement-system.js';

import {
  MatchmakingService,
  type MatchCreatedEvent,
  type PublicMatchmakingStatusEvent,
} from './matchmaking/matchmaking.service.js';

import { GameManagerService } from './sessions/game-manager.service.js';

type GameSocketData = {
  user?: WsUser;
  gameId?: string;
  spectator?: boolean;
};

type Direction = MovementDirection;

type GameInput =
  | { action: 'move'; direction: Direction }
  | { action: 'movement'; input: MovementPriorityInput }
  | { action: 'stop' }
  | { action: 'place-bomb' }
  | { action: 'place-pot' };

@WebSocketGateway({
  namespace: '/game',
  ...websocketOptions,
})
@UseFilters(new WsExceptionsFilter())
export class GameGateway
  implements OnGatewayInit, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(GameGateway.name);

  @WebSocketServer()
  server!: Namespace;

  private requestingSocketId?: string;

  private unsubscribeFromMatchCreation?: () => void;
  private unsubscribeFromMatchmakingStatus?: () => void;
  private unsubscribeFromGameTicks?: () => void;
  private readonly pendingDisconnects = new Map<
    string,
    ReturnType<typeof setTimeout>
  >();
  private readonly disconnectGraceMs: number;

  constructor(
    private readonly wsAuth: WsJwtAuthService,
    private readonly matchmaking: MatchmakingService,
    private readonly gameManager: GameManagerService,
    private readonly chatGateway: ChatGateway
  ) {
    const configuredGraceMs = Number(process.env.GAME_DISCONNECT_GRACE_MS);
    this.disconnectGraceMs =
      Number.isSafeInteger(configuredGraceMs) && configuredGraceMs > 0
        ? configuredGraceMs
        : TIMING_DEFAULTS.disconnectGraceMs;
  }

  afterInit(server: Namespace): void {
    this.wsAuth.attach(server);
  }

  onModuleInit(): void {
    this.unsubscribeFromMatchCreation =
      this.matchmaking.subscribeToMatchCreation((event) => {
        void this.handleMatchCreated(event).catch((error: unknown) => {
          this.logger.error(
            `Could not notify players about game ${event.session.id}: ${
              error instanceof Error ? error.message : String(error)
            }`
          );
        });
      });

    this.unsubscribeFromMatchmakingStatus =
      this.matchmaking.subscribeToStatusChanges((event) => {
        this.emitMatchmakingStatus(event);
      });

    this.unsubscribeFromGameTicks = this.gameManager.subscribeToTicks(
      (session, result) => {
        this.handleGameTick(session, result);
      }
    );
  }

  onModuleDestroy(): void {
    this.unsubscribeFromMatchCreation?.();
    this.unsubscribeFromMatchmakingStatus?.();
    this.unsubscribeFromGameTicks?.();

    for (const timeout of this.pendingDisconnects.values()) {
      clearTimeout(timeout);
    }

    this.pendingDisconnects.clear();
  }

  // --------------------------------------------------
  // MATCHMAKING
  // --------------------------------------------------

  /** Enqueues or creates a match for the caller and emits the initial matchmaking status. */
  @SubscribeMessage('game:matchmaking')
  handleMatchmaking(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown
  ): void {
    const user = this.getAuthenticatedUser(client);
    const request = this.parseMatchmakingRequest(body);

    this.requestingSocketId = client.id;

    try {
      const result = this.matchmaking.requestMatchmaking(user, request);

      if (result.mode === 'PUBLIC') {
        client.emit('game:matchmakingStatus', result);
        return;
      }

      client.emit('game:matchmakingStatus', {
        mode: result.mode,
        status: 'CREATED',
        gameId: result.session.id,
      });
    } finally {
      this.requestingSocketId = undefined;
    }
  }

  /** Cancels the caller's active matchmaking search and emits the cancellation result. */
  @SubscribeMessage('game:cancelMatchmaking')
  handleCancelMatchmaking(@ConnectedSocket() client: Socket): void {
    const user = this.getAuthenticatedUser(client);

    const cancelled = this.matchmaking.cancelMatchmaking(user.id);

    client.emit('game:matchmakingCancelled', {
      cancelled,
    });
  }

  /** Starts the caller's active public matchmaking batch immediately if enough players are ready. */
  @SubscribeMessage('game:startMatchmakingNow')
  handleStartMatchmakingNow(@ConnectedSocket() client: Socket): void {
    const user = this.getAuthenticatedUser(client);
    this.matchmaking.startPublicMatchNow(user.id);
  }

  // --------------------------------------------------
  // JOIN / RECONNECTION
  // --------------------------------------------------

  /** Joins or reconnects a socket to an active match room as a player or spectator and emits a snapshot. */
  @SubscribeMessage('game:join')
  async handleJoinGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown
  ): Promise<void> {
    const user = this.getAuthenticatedUser(client);
    const gameId = this.readString(body, 'gameId');
    const spectator = this.readBoolean(body, 'spectator');

    if (!gameId) {
      throw new WsException('A valid game ID is required');
    }

    const session = this.gameManager.getSession(gameId);

    if (!session || session.status === 'FINISHED') {
      throw new WsException('Game not found or already finished');
    }

    const player = this.findHumanPlayer(session, user.id);

    if (!spectator && (!player || !player.alive)) {
      throw new WsException('You are not an active participant in this game');
    }

    const data = client.data as GameSocketData;

    if (data.gameId && data.gameId !== gameId) {
      const previousGameId = data.gameId;
      const wasSpectator = data.spectator === true;

      await client.leave(`match:${previousGameId}`);
      delete data.gameId;
      delete data.spectator;

      if (!wasSpectator) {
        this.beginDisconnectGracePeriod(previousGameId, user.id, client.id);
      }
    }

    await client.join(`match:${gameId}`);

    data.gameId = gameId;
    data.spectator = spectator;

    const reconnected =
      !spectator && this.cancelPendingDisconnect(gameId, user.id);

    client.emit('game:joined', {
      gameId,
      spectator,
      snapshot: this.toGameSnapshot(session),
    });

    if (!spectator) {
      this.server
        .to(`match:${gameId}`)
        .emit(reconnected ? 'game:playerReconnected' : 'game:playerJoined', {
          gameId,
          userId: user.id,
          username: user.username,
        });
    }
  }

  // --------------------------------------------------
  // VOLUNTARY ABANDONMENT
  // --------------------------------------------------

  /** Eliminates an abandoning player from their match, notifies the room, and detaches their socket. */
  @SubscribeMessage('game:abandon')
  async handleAbandonGame(@ConnectedSocket() client: Socket): Promise<void> {
    const user = this.getAuthenticatedUser(client);
    const data = client.data as GameSocketData;
    const gameId = data.gameId;

    if (!gameId || !this.server) {
      return;
    }

    this.cancelPendingDisconnect(gameId, user.id);

    // Spectators only leave the room; they do not occupy a player slot in the match.
    if (!data.spectator) {
      const eliminated = this.gameManager.eliminatePlayer(gameId, user.id);

      if (eliminated) {
        const room = this.server.to(`match:${gameId}`);
        const payload = { gameId, userId: user.id };

        room.emit('game:playerAbandoned', payload);
        room.emit('game:playerLeft', payload);
      }
    }

    // The abandoning socket leaves the room; other tabs of the same account
    // become spectators so they can keep watching without controlling the dead player.
    const userSockets = data.spectator
      ? [client]
      : [...this.server.sockets.values()].filter((socket) => {
          const socketData = socket.data as GameSocketData;

          return (
            socketData.user?.id === user.id && socketData.gameId === gameId
          );
        });

    await Promise.all(
      userSockets.map(async (socket) => {
        const socketData = socket.data as GameSocketData;

        if (!data.spectator && socket.id !== client.id) {
          socketData.spectator = true;
          return;
        }

        await socket.leave(`match:${gameId}`);
        delete socketData.gameId;
        delete socketData.spectator;
      })
    );
  }

  // --------------------------------------------------
  // GAME INPUT
  // --------------------------------------------------

  /** Applies a player's movement or bomb-placement input to their active match session. */
  @SubscribeMessage('game:input')
  handleInput(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: unknown
  ): void {
    const user = this.getAuthenticatedUser(client);
    const data = client.data as GameSocketData;
    const gameId = data.gameId;

    if (!gameId || data.spectator) {
      throw new WsException('Join a game as a player first');
    }

    const session = this.gameManager.getSession(gameId);

    if (!session || session.status === 'FINISHED') {
      throw new WsException('Game is not active');
    }

    const player = this.findHumanPlayer(session, user.id);

    if (!player) {
      throw new WsException('You are not a participant in this game');
    }

    const input = this.parseInput(body);

    if (input.action === 'place-bomb' || input.action === 'place-pot') {
      const result = placeBomb(
        session,
        player.id,
        randomUUID(),
        this.gameManager.getNowMs()
      );

      if (!result.success) {
        client.emit('game:inputRejected', {
          action: 'place-bomb',
          reason: result.reason,
        });

        return;
      }

      client.emit('game:bombPlaced', result);

      return;
    }

    let movement: MovementPriorityInput;

    if (input.action === 'movement') {
      movement = input.input;
    } else if (input.action === 'stop') {
      movement = [];
    } else {
      movement = [input.direction];
    }

    const result = setPlayerMovementInput(session, player.id, movement);

    if (!result.success) {
      client.emit('game:inputRejected', {
        action: 'movement',
        reason: result.reason,
      });
    }
  }

  // --------------------------------------------------
  // DISCONNECTION / RECONNECTION GRACE PERIOD
  // --------------------------------------------------

  /** Starts the disconnect grace period when a player's last active socket leaves an ongoing match. */
  handleDisconnect(client: Socket): void {
    const data = client.data as GameSocketData;
    const user = data.user;
    const gameId = data.gameId;

    if (!user || !gameId || !this.server || data.spectator) {
      return;
    }

    // If another tab is still connected as a player, keep the match running without starting the grace timer.
    this.beginDisconnectGracePeriod(gameId, user.id, client.id);
  }

  // --------------------------------------------------
  // MATCH CREATION
  // --------------------------------------------------

  private async handleMatchCreated(event: MatchCreatedEvent): Promise<void> {
    if (!this.server) {
      return;
    }

    const { session, userIds } = event;

    const allowedUsers = new Set(userIds);
    const room = `match:${session.id}`;

    const snapshot = this.toGameSnapshot(session);

    // Auto-join all connected sockets belonging to matched players.
    for (const socket of this.server.sockets.values()) {
      const data = socket.data as GameSocketData;
      const user = data.user;

      if (!user || !allowedUsers.has(user.id)) {
        continue;
      }

      if (data.gameId && data.gameId !== session.id) {
        this.stopPlayerMovement(data.gameId, user.id);

        await socket.leave(`match:${data.gameId}`);
      }

      await socket.join(room);

      data.gameId = session.id;
      data.spectator = false;

      socket.emit('game:found', {
        gameId: session.id,
        mode: session.mode,
        playerId: String(user.id),
        snapshot,
      });
    }

    // Match just started: update friends' presence to `in_game`.
    await Promise.all(
      userIds.map((userId) =>
        this.chatGateway.notifyFriendsStatus(userId, true)
      )
    );
  }

  // --------------------------------------------------
  // MATCHMAKING NOTIFICATIONS
  // --------------------------------------------------

  private emitMatchmakingStatus(event: PublicMatchmakingStatusEvent): void {
    if (!this.server) {
      return;
    }

    const { userIds, ...payload } = event;

    const allowedUsers = new Set(userIds);

    for (const socket of this.server.sockets.values()) {
      const user = (socket.data as GameSocketData).user;

      if (
        user &&
        allowedUsers.has(user.id) &&
        socket.id !== this.requestingSocketId
      ) {
        socket.emit('game:matchmakingStatus', payload);
      }
    }
  }

  // --------------------------------------------------
  // GAME LOOP / SNAPSHOTS
  // --------------------------------------------------

  private handleGameTick(session: GameSession, result: GameTickResult): void {
    if (!this.server) {
      return;
    }

    const snapshot = this.toGameSnapshot(session);

    const room = this.server.to(`match:${session.id}`);

    room.emit('game:state', snapshot);

    if (result.started) {
      room.emit('game:started', {
        gameId: session.id,
        snapshot,
      });
    }

    if (result.outcome?.newlyFinished) {
      this.clearPendingDisconnectsForGame(session.id);

      room.emit('game:finished', {
        gameId: session.id,
        winnerId: session.winnerId,
        snapshot,
      });

      // Session is now FINISHED: return players' presence to `online`.
      const userIds = [...session.players.values()]
        .filter((player) => !player.isBot && player.userId)
        .map((player) => Number(player.userId));

      void Promise.all(
        userIds.map((userId) =>
          this.chatGateway.notifyFriendsStatus(userId, true)
        )
      );
    }
  }

  private toGameSnapshot(session: GameSession): GameSnapshot {
    const nowMs = this.gameManager.getNowMs();
    const countdownRemainingMs =
      session.status === 'COUNTDOWN'
        ? Math.max(0, session.createdAtMs + GAME_DEFAULTS.countdownMs - nowMs)
        : undefined;

    return {
      gameId: session.id,
      mode: session.mode,
      status: session.status,

      // Clock anchor for `bombs.detonateAt` and `explosions.expiresAt`.
      serverNowMs: nowMs,

      elapsedMs:
        session.startedAtMs === null
          ? 0
          : Math.max(0, nowMs - session.startedAtMs),
      matchDurationMs: session.settings.matchDurationMs,
      ...(countdownRemainingMs !== undefined ? { countdownRemainingMs } : {}),

      board: {
        width: session.board.width,
        height: session.board.height,
        tiles: session.board.tiles.map((row) => [...row]),
      },

      players: [...session.players.values()].map((player) => ({
        id: player.id,
        displayName: player.displayName,
        color: player.color,
        isBot: player.isBot,
        position: { ...player.position },
        alive: player.alive,
        bombCapacity: player.bombCapacity,
        blastRadius: player.blastRadius,
        speed: tilesPerSecondToSpeedLevel(player.speedTilesPerSecond),
      })),

      bombs: [...session.bombs.values()].map((bomb) => ({
        id: bomb.id,
        ownerId: bomb.ownerId,
        position: { ...bomb.position },
        detonateAt: bomb.detonateAtMs,
        blastRadius: bomb.blastRadius,
      })),

      explosions: [...session.explosions.values()].map((explosion) => ({
        id: explosion.id,
        cells: explosion.cells.map((cell) => ({ ...cell })),
        expiresAt: explosion.expiresAtMs,
      })),

      powerUps: [...session.powerUps.values()].map((powerUp) => ({
        id: powerUp.id,
        type: powerUp.type,
        position: { ...powerUp.position },
      })),

      winnerId: session.winnerId,
    };
  }

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  private disconnectKey(gameId: string, userId: number): string {
    return `${gameId}\u0000${userId}`;
  }

  private hasAnotherActivePlayerSocket(
    gameId: string,
    userId: number,
    excludedSocketId?: string
  ): boolean {
    if (!this.server) {
      return false;
    }

    return [...this.server.sockets.values()].some((socket) => {
      if (socket.id === excludedSocketId) {
        return false;
      }

      const data = socket.data as GameSocketData;

      return (
        data.user?.id === userId &&
        data.gameId === gameId &&
        data.spectator !== true
      );
    });
  }

  private beginDisconnectGracePeriod(
    gameId: string,
    userId: number,
    excludedSocketId?: string
  ): void {
    if (
      !this.server ||
      this.hasAnotherActivePlayerSocket(gameId, userId, excludedSocketId)
    ) {
      return;
    }

    const session = this.gameManager.getSession(gameId);
    const player = session ? this.findHumanPlayer(session, userId) : undefined;

    if (!session || session.status === 'FINISHED' || !player?.alive) {
      return;
    }

    const key = this.disconnectKey(gameId, userId);
    this.cancelPendingDisconnect(gameId, userId);
    this.stopPlayerMovement(gameId, userId);

    const timeout = setTimeout(() => {
      this.expireDisconnectGracePeriod(gameId, userId);
    }, this.disconnectGraceMs);

    this.pendingDisconnects.set(key, timeout);

    this.server.to(`match:${gameId}`).emit('game:playerDisconnected', {
      gameId,
      userId,
      graceMs: this.disconnectGraceMs,
    });
  }

  private expireDisconnectGracePeriod(gameId: string, userId: number): void {
    const key = this.disconnectKey(gameId, userId);

    // A cancelled timeout may already be queued in the event loop; do not eliminate if so.
    if (!this.pendingDisconnects.has(key)) {
      return;
    }

    this.pendingDisconnects.delete(key);

    if (
      !this.server ||
      this.hasAnotherActivePlayerSocket(gameId, userId) ||
      !this.gameManager.eliminatePlayer(gameId, userId)
    ) {
      return;
    }

    this.server.to(`match:${gameId}`).emit('game:playerLeft', {
      gameId,
      userId,
    });
  }

  private cancelPendingDisconnect(gameId: string, userId: number): boolean {
    const key = this.disconnectKey(gameId, userId);
    const timeout = this.pendingDisconnects.get(key);

    if (!timeout) {
      return false;
    }

    clearTimeout(timeout);
    this.pendingDisconnects.delete(key);
    return true;
  }

  private clearPendingDisconnectsForGame(gameId: string): void {
    const prefix = `${gameId}\u0000`;

    for (const [key, timeout] of this.pendingDisconnects) {
      if (key.startsWith(prefix)) {
        clearTimeout(timeout);
        this.pendingDisconnects.delete(key);
      }
    }
  }

  private findHumanPlayer(session: GameSession, userId: number) {
    const expectedUserId = String(userId);

    return [...session.players.values()].find(
      (player) =>
        !player.isBot && (player.userId ?? player.id) === expectedUserId
    );
  }

  private stopPlayerMovement(gameId: string, userId: number): void {
    const session = this.gameManager.getSession(gameId);

    if (!session) {
      return;
    }

    const player = this.findHumanPlayer(session, userId);

    if (player) {
      player.movementInput = {
        up: false,
        down: false,
        left: false,
        right: false,
      };
      player.movementPriorities = [];
    }
  }

  private getAuthenticatedUser(client: Socket): WsUser {
    const user = (client.data as GameSocketData).user;

    if (!user) {
      throw new WsException('Unauthorized');
    }

    return user;
  }

  private parseMatchmakingRequest(body: unknown): MatchmakingRequest {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new WsException('Invalid matchmaking request');
    }

    const value = body as Record<string, unknown>;

    if (
      typeof value.mapId !== 'string' ||
      !value.mapId.trim() ||
      !['PUBLIC', 'PRIVATE', 'PRACTICE'].includes(value.mode as string)
    ) {
      throw new WsException('Invalid matchmaking request');
    }

    if (
      value.settings !== undefined &&
      (typeof value.settings !== 'object' ||
        value.settings === null ||
        Array.isArray(value.settings))
    ) {
      throw new WsException('Invalid matchmaking settings');
    }

    return {
      mapId: value.mapId.trim(),
      mode: value.mode as MatchmakingRequest['mode'],
      ...(value.settings !== undefined
        ? {
            settings: value.settings as MatchmakingRequest['settings'],
          }
        : {}),
    };
  }

  private parseInput(body: unknown): GameInput {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new WsException('Invalid game input');
    }

    const value = body as Record<string, unknown>;

    // Backward compatibility with legacy single-direction movement events.
    if (
      value.action === 'move' &&
      ['up', 'down', 'left', 'right'].includes(value.direction as string)
    ) {
      return {
        action: 'move',
        direction: value.direction as Direction,
      };
    }

    // Priority-ordered list of held directions; also accepts the legacy boolean-map payload.
    if (value.action === 'movement') {
      const movement = value.input;
      const directions: readonly Direction[] = ['up', 'down', 'left', 'right'];

      if (Array.isArray(movement)) {
        if (
          movement.length <= directions.length &&
          movement.every((direction) =>
            directions.includes(direction as Direction)
          ) &&
          new Set(movement).size === movement.length
        ) {
          return {
            action: 'movement',
            input: movement as MovementPriorityInput,
          };
        }
      } else if (
        typeof movement === 'object' &&
        movement !== null &&
        !Array.isArray(movement) &&
        directions.every(
          (direction) =>
            typeof (movement as Record<string, unknown>)[direction] ===
            'boolean'
        )
      ) {
        const legacyInput = movement as MovementInput;
        const activeDirections = directions.filter(
          (direction) => legacyInput[direction]
        );

        if (activeDirections.length <= 1) {
          return {
            action: 'movement',
            input: activeDirections,
          };
        }
      }
    }

    if (value.action === 'stop') {
      return { action: 'stop' };
    }

    if (value.action === 'place-bomb') {
      return { action: 'place-bomb' };
    }

    // Backward compatibility with legacy action name.
    if (value.action === 'place-pot') {
      return { action: 'place-pot' };
    }

    throw new WsException('Invalid game input');
  }

  private readString(body: unknown, key: string): string {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return '';
    }

    const value = (body as Record<string, unknown>)[key];

    return typeof value === 'string' ? value.trim() : '';
  }

  private readBoolean(body: unknown, key: string): boolean {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return false;
    }

    return (body as Record<string, unknown>)[key] === true;
  }
}
