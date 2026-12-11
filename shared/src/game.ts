export const PLAYER_COLORS = ["blue", "green", "red", "yellow"] as const;

export type PlayerColor = (typeof PLAYER_COLORS)[number];

export const MAP_IDS = ["map1", "map2", "map3"] as const;

export type MapId = (typeof MAP_IDS)[number];

export const GAME_MODES = ["PUBLIC", "PRIVATE", "PRACTICE"] as const;

export type GameMode = (typeof GAME_MODES)[number];

export const PRACTICE_BOT_BEHAVIORS = ["static", "active"] as const;

export type PracticeBotBehavior = (typeof PRACTICE_BOT_BEHAVIORS)[number];

export const PRACTICE_BOT_COUNTS = [1, 2, 3] as const;

export type PracticeBotCount = (typeof PRACTICE_BOT_COUNTS)[number];

export type GameStatus = "COUNTDOWN" | "RUNNING" | "OVERTIME" | "FINISHED";

export type TerrainType = "FLOOR" | "WALL" | "DESTRUCTIBLE" | "INDESTRUCTIBLE";

export type PowerUpType = "EXTRA_BOMB" | "BLAST_RADIUS" | "SPEED";

export type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

export interface Position {
  x: number;
  y: number;
}

/**
 * Ajustes configurables de una partida.
 * - `fuseTime` se expresa en segundos.
 * - `powerUpDropRate` es un porcentaje entero (0–100).
 * - `matchDurationSeconds` es la duración reglamentaria en segundos antes de overtime.
 */
export interface GameSettings {
  initialBombs: number;
  initialSpeed: number;
  initialBlastRadius: number;
  fuseTime: number;
  powerUpDropRate: number;
  matchDurationSeconds: number;
  botBehavior?: PracticeBotBehavior;
  botCount?: PracticeBotCount;
}

/**
 * Configuración compartida del grupo en el lobby (sincronizada en vivo desde el host).
 */
export interface LobbyConfig {
  mode: GameMode;
  mapId: MapId;
  settings: GameSettings;
}

/**
 * Petición para solicitar una partida.
 * El servidor deberá validar estos datos.
 */
export interface MatchmakingRequest {
  mapId: string;
  mode: GameMode;
  settings?: GameSettings;
}

/**
 * Representación pública de un jugador.
 * No contiene datos privados de la cuenta.
 */
export interface GamePlayerSnapshot {
  id: string;
  displayName?: string;
  color?: PlayerColor;
  isBot: boolean;
  position: Position;
  alive: boolean;
  bombCapacity: number;
  blastRadius: number;
  speed: number;
}

/**
 * Representación pública del tablero.
 */
export interface BoardSnapshot {
  width: number;
  height: number;
  tiles: TerrainType[][];
}

export interface BombSnapshot {
  id: string;
  ownerId: string;
  position: Position;
  detonateAt: number;
  blastRadius: number;
}

export interface ExplosionSnapshot {
  id: string;
  cells: Position[];
  expiresAt: number;
}

export interface PowerUpSnapshot {
  id: string;
  type: PowerUpType;
  position: Position;
}

export interface GameSnapshot {
  gameId: string;
  mode: GameMode;
  status: GameStatus;
  /**
   * Reloj absoluto del servidor (monotónico) al emitir el snapshot.
   *
   * `bombs.detonateAt` y `explosions.expiresAt` viajan en ese mismo
   * dominio de tiempo, así que sin este ancla el cliente no puede
   * compararlos con su propio reloj de escena (arranca en 0).
   */
  serverNowMs: number;
  elapsedMs: number;
  matchDurationMs?: number;
  countdownRemainingMs?: number;
  board: BoardSnapshot;
  players: GamePlayerSnapshot[];
  bombs: BombSnapshot[];
  explosions: ExplosionSnapshot[];
  powerUps: PowerUpSnapshot[];
  winnerId: string | null;
}

export interface WorldPosition {
  x: number;
  y: number;
}

export type MovementDirection = "up" | "down" | "left" | "right";

/**
 * Direcciones mantenidas por el jugador, ordenadas por prioridad
 * (la primera es la última tecla pulsada). Una lista vacía detiene
 * el movimiento.
 */
export type MovementPriorityInput = MovementDirection[];

/** Dirección cardinal efectiva, utilizada también por los pilotos locales. */
export interface MovementInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}
