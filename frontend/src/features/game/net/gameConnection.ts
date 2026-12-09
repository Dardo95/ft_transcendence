import { TIMING_DEFAULTS } from '@transcendence/shared';
import type {
  GameSnapshot,
  MovementDirection,
  MovementInput,
  MovementPriorityInput,
} from '@transcendence/shared';

/**
 * Conexión de la partida con el backend.
 *
 * Responsable:
 * - Unirse a una partida (`game:join`) y notificar el snapshot inicial.
 * - Recibir snapshots autoritativos (`game:state`, 20 Hz).
 * - Enviar input (`game:input`).
 * - Re-join automático tras una reconexión.
 *
 * No:
 * - Dibujar (lo hace `GameViewport`).
 * - Gestionar el ciclo de vida del socket (lo hace `useSocketStore`).
 */

export type GameJoinFailure = 'timeout' | 'rejected';

/** Payload de `game:inputRejected`: qué input y por qué. */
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
 * Mínimo de `socket.io-client` que usa la conexión. Permite
 * inyectar un doble en los tests sin montar un socket real.
 *
 * Los handlers reciben `unknown` (no `any[]`): es asignable a
 * la firma de `socket.io` y evita `@typescript-eslint/no-explicit-any`.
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

export class GameConnection {
  private readonly socket: GameSocketLike;
  private readonly callbacks: GameConnectionCallbacks;

  private gameId: string | null = null;
  private joined = false;
  /** Al menos un `game:joined` llegó en esta sesión (distingue join inicial de reconexión). */
  private hasJoined = false;
  private spectator = false;
  private gameFinished = false;
  /** El intento actual terminó (éxito o fallo): evita dobles avisos. */
  private settled = false;
  private active = false;
  /**
   * Hubo una desconexión tras el último join: `socket.io`
   * bufferiza el `game:join` emitido sin conexión, así que sin
   * este flag `handleConnect` lo reenviaría (join duplicado).
   */
  private needsRejoin = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(socket: GameSocketLike, callbacks: GameConnectionCallbacks) {
    this.socket = socket;
    this.callbacks = callbacks;
  }

  /** Se une a `gameId` y arranca la espera del snapshot inicial. */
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

  /**
   * Fuerza un intento inmediato de reconexión si la sesión quedó pendiente
   * de re-join (por ejemplo, cuando el navegador recupera red antes del
   * siguiente backoff de socket.io).
   */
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

  sendMovement(movement: MovementPriorityInput | MovementInput): void {
    if (!this.joined || this.spectator) {
      return;
    }

    this.socket.emit('game:input', {
      action: 'movement',
      input: toMovementPriorities(movement),
    });
  }

  sendBomb(): void {
    if (!this.joined || this.spectator) {
      return;
    }

    this.socket.emit('game:input', { action: 'place-bomb' });
  }

  /**
   * Abandona voluntariamente la partida. A diferencia de `destroy()`,
   * esta acción elimina la vida del jugador en el servidor.
   */
  abandon(): void {
    if (
      this.active &&
      this.joined &&
      this.gameId &&
      !this.gameFinished &&
      this.socket.connected
    ) {
      // Evita que destroy() envíe un input STOP después del abandono.
      this.gameFinished = true;
      this.socket.emit('game:abandon');
    }

    this.destroy();
  }

  /**
   * Detiene al jugador en el servidor y deja de escuchar. El
   * socket es global: sin este stop el jugador seguiría andando.
   */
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
    // Un rechazo posterior (input inválido, partida terminada) no
    // debe tumbar una partida ya unida.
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
    // Solo re-entrar tras una desconexión real: si el socket
    // estaba caído al hacer `join()`, socket.io ya bufferizó y
    // envió ese mismo `game:join` al conectar.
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
      // Cancela cualquier timeout de re-join en vuelo para no
      // disparar un fallo prematuro si el socket vuelve a caer.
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
