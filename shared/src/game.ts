/**
 * Shared game domain types, WebSocket snapshots, and movement input shapes.
 * Used by: backend game/lobby gateways & engine and frontend game/lobby/spectator features.
 */

/** Selectable player sprite colors in lobby and matches. */
export const PLAYER_COLORS = ["blue", "green", "red", "yellow"] as const;

export type PlayerColor = (typeof PLAYER_COLORS)[number];

/** Built-in arena map identifiers matching `backend/maps/<id>.txt`. */
export const MAP_IDS = ["map1", "map2", "map3"] as const;

export type MapId = (typeof MAP_IDS)[number];

/** Supported matchmaking and session modes. */
export const GAME_MODES = ["PUBLIC", "PRIVATE", "PRACTICE"] as const;

export type GameMode = (typeof GAME_MODES)[number];

/** Practice-mode bot AI behavior options (`static` stands still, `active` moves and bombs). */
export const PRACTICE_BOT_BEHAVIORS = ["static", "active"] as const;

export type PracticeBotBehavior = (typeof PRACTICE_BOT_BEHAVIORS)[number];

/** Allowed number of practice bots selectable in the lobby. */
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
 * Configurable match settings:
 * - `fuseTime` in seconds
 * - `powerUpDropRate` as an integer percentage (0-100)
 * - `matchDurationSeconds` before sudden-death overtime begins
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

/** Group configuration synchronized live from the lobby host. */
export interface LobbyConfig {
  mode: GameMode;
  mapId: MapId;
  settings: GameSettings;
}

export interface MatchmakingRequest {
  mapId: string;
  mode: GameMode;
  settings?: GameSettings;
}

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
  /** Monotonic server clock when this snapshot was emitted; anchors `detonateAt` and `expiresAt`. */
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

/** Held movement directions ordered by priority (first is most recent; empty stops movement). */
export type MovementPriorityInput = MovementDirection[];

export interface MovementInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}
