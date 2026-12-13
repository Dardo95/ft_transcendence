/**
 * Socket.IO match connection handling join, 20 Hz state snapshots, player input,
 * and automatic rejoin after transient disconnects.
 */

import { TIMING_DEFAULTS } from '@transcendence/shared';
import type {
  GameSnapshot,
  MovementDirection,
  MovementInput,
  MovementPriorityInput,
} from '@transcendence/shared';

export type GameJoinFailure = 'timeout' | 'rejected';

/** Payload of `game:inputRejected`: rejected action and reason. */
export interface GameInputRejected {
  action: 'place-bomb' | 'movement' | string;
  reason: string;
}

export interface GameConnectionCallbacks {
  onJoined: (snapshot: GameSnapshot) => void;
  onState: (snapshot: GameSnapshot) => void;
  onFailed: (reason: GameJoinFailure) => void;
  onDisconnected?: () => void;
  onInputRejected?: (rejected: GameInputRejected) => void;
}

/**
 * Minimal `socket.io-client` surface used by `GameConnection`, allowing tests
 * to inject a lightweight fake without a real socket. Handlers accept `unknown`
 * to stay assignable to socket.io without `any`.
 */
export interface GameSocketLike {
  connected: boolean;
  connect: () => void;
  emit: (event: string, payload?: unknown) => unknown;
  on: (event: string, handler: (payload: unknown) => void) => void;
  off: (event: string, handler: (payload: unknown) => void) => void;
}

function isGameSnapshot(value: unknown): value is GameSnapshot {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Partial<GameSnapshot>;

  return (
    typeof candidate.gameId === 'string' &&
    typeof candidate.board === 'object' &&
    candidate.board !== null &&
    Array.isArray(candidate.players)
  );
}

function extractJoinedSnapshot(payload: unknown): GameSnapshot | null {
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }

  const snapshot = (payload as { snapshot?: unknown }).snapshot;

  return isGameSnapshot(snapshot) ? snapshot : null;
}

const MOVEMENT_DIRECTIONS: readonly MovementDirection[] = [
  'up',
  'down',
  'left',
  'right',
];

function toMovementPriorities(
  movement: MovementPriorityInput | MovementInput
): MovementPriorityInput {
  if (Array.isArray(movement)) {
    if (
      movement.length > MOVEMENT_DIRECTIONS.length ||
      movement.some(
        (direction) =>
          !MOVEMENT_DIRECTIONS.includes(direction as MovementDirection)
      ) ||
      new Set(movement).size !== movement.length
    ) {
      return [];
    }

    return [...movement];
  }

  const directions = MOVEMENT_DIRECTIONS.filter(
    (direction) => movement[direction] === true
  );

  return directions.length > 1 ? [] : directions;
}

/** Manages the Socket.IO protocol for a single active match session. */
export class GameConnection {
  private readonly socket: GameSocketLike;
  private readonly callbacks: GameConnectionCallbacks;

  private gameId: string | null = null;
  private joined = false;
  /** True after the first `game:joined` in this session (distinguishes initial join from reconnect). */
  private hasJoined = false;
  private spectator = false;
  private gameFinished = false;
  /** True once the current join attempt succeeded or failed, preventing duplicate callbacks. */
  private settled = false;
  private active = false;
  /**
   * True after a disconnect following the last join; socket.io buffers `game:join`
   * emitted while disconnected, so `handleConnect` only re-emits when this flag is set.
   */
  private needsRejoin = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(socket: GameSocketLike, callbacks: GameConnectionCallbacks) {
    this.socket = socket;
    this.callbacks = callbacks;
  }

  /** Joins `gameId` and waits for the initial snapshot. */
  join(gameId: string, options: { spectator?: boolean } = {}): void {
    this.removeListeners();
    this.gameId = gameId;
    this.joined = false;
    this.hasJoined = false;
    this.spectator = options.spectator === true;
    this.gameFinished = false;
    this.active = true;
    this.needsRejoin = false;
    this.addListeners();

    if (!this.socket.connected) {
      this.socket.connect();
    }

    this.requestJoin();
  }

  /** Forces an immediate reconnect attempt if the session is awaiting rejoin (e.g. browser came online). */
  reconnectIfNeeded(): void {
    if (
      this.active &&
      !this.gameFinished &&
      this.needsRejoin &&
      !this.socket.connected
    ) {
      this.socket.connect();
    }
  }

  /** Sends prioritized movement directions to the server. */
  sendMovement(movement: MovementPriorityInput | MovementInput): void {
    if (!this.joined || this.spectator) {
      return;
    }

    this.socket.emit('game:input', {
      action: 'movement',
      input: toMovementPriorities(movement),
    });
  }

  /** Requests bomb placement on the server. */
  sendBomb(): void {
    if (!this.joined || this.spectator) {
      return;
    }

    this.socket.emit('game:input', { action: 'place-bomb' });
  }

  /** Voluntarily abandons the match (eliminates the player on the server) and cleans up. */
  abandon(): void {
    if (
      this.active &&
      this.joined &&
      this.gameId &&
      !this.gameFinished &&
      this.socket.connected
    ) {
      // Prevent destroy() from emitting a STOP input after abandoning.
      this.gameFinished = true;
      this.socket.emit('game:abandon');
    }

    this.destroy();
  }

  /** Stops the player on the shared global socket and detaches all listeners. */
  destroy(): void {
    this.sendStop();
    this.removeListeners();
    this.clearTimer();
    this.gameId = null;
    this.joined = false;
    this.hasJoined = false;
    this.spectator = false;
    this.gameFinished = false;
    this.active = false;
    this.needsRejoin = false;
  }

  private sendStop(): void {
    if (
      !this.joined ||
      this.spectator ||
      this.gameFinished ||
      !this.socket.connected
    ) {
      return;
    }

    this.socket.emit('game:input', { action: 'stop' });
  }

  private requestJoin(): void {
    if (!this.gameId) {
      return;
    }

    this.settled = false;
    this.clearTimer();
    this.socket.emit(
      'game:join',
      this.spectator
        ? { gameId: this.gameId, spectator: true }
        : { gameId: this.gameId }
    );
    this.timer = setTimeout(
      () => this.fail('timeout'),
      TIMING_DEFAULTS.gameJoinTimeoutMs
    );
  }

  private fail(reason: GameJoinFailure): void {
    if (this.settled || !this.active) {
      return;
    }

    this.settled = true;
    this.clearTimer();
    this.callbacks.onFailed(reason);
  }

  private readonly handleJoined = (payload: unknown): void => {
    const snapshot = extractJoinedSnapshot(payload);

    if (!snapshot) {
      return;
    }

    this.settled = true;
    this.joined = true;
    this.hasJoined = true;
    this.gameFinished = snapshot.status === 'FINISHED';
    this.clearTimer();
    this.callbacks.onJoined(snapshot);
  };

  private readonly handleState = (payload: unknown): void => {
    if (!isGameSnapshot(payload)) {
      return;
    }

    this.gameFinished = payload.status === 'FINISHED';
    this.callbacks.onState(payload);
  };

  private readonly handleException = (): void => {
    // Post-join exceptions (invalid input, finished match) must not tear down an active session.
    if (this.joined) {
      return;
    }

    this.fail('rejected');
  };

  private readonly handleInputRejected = (payload: unknown): void => {
    if (!this.joined) {
      return;
    }

    if (typeof payload !== 'object' || payload === null) {
      return;
    }

    const candidate = payload as Partial<GameInputRejected>;

    if (
      typeof candidate.action !== 'string' ||
      typeof candidate.reason !== 'string'
    ) {
      return;
    }

    this.callbacks.onInputRejected?.({
      action: candidate.action,
      reason: candidate.reason,
    });
  };

  private readonly handleConnect = (): void => {
    // Only rejoin after an actual disconnect; if the socket was disconnected on
    // initial `join()`, socket.io already buffered and sent that `game:join`.
    if (this.gameId && this.needsRejoin && !this.gameFinished) {
      this.needsRejoin = false;
      this.requestJoin();
    }
  };

  private readonly handleDisconnect = (): void => {
    this.joined = false;

    if (!this.active || this.gameFinished) {
      this.needsRejoin = false;
      this.clearTimer();
      return;
    }

    this.needsRejoin = true;

    if (this.hasJoined) {
      // Cancel any in-flight rejoin timeout so a second drop does not fail prematurely.
      this.clearTimer();
      this.callbacks.onDisconnected?.();
    }
  };

  private addListeners(): void {
    this.socket.on('game:joined', this.handleJoined);
    this.socket.on('game:state', this.handleState);
    this.socket.on('game:inputRejected', this.handleInputRejected);
    this.socket.on('exception', this.handleException);
    this.socket.on('connect', this.handleConnect);
    this.socket.on('disconnect', this.handleDisconnect);
  }

  private removeListeners(): void {
    this.socket.off('game:joined', this.handleJoined);
    this.socket.off('game:state', this.handleState);
    this.socket.off('game:inputRejected', this.handleInputRejected);
    this.socket.off('exception', this.handleException);
    this.socket.off('connect', this.handleConnect);
    this.socket.off('disconnect', this.handleDisconnect);
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
