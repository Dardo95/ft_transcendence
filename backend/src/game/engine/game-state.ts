/** Core mutable state interfaces for active game sessions, entities, and overtime. */
import type {
  BotBrainState,
  GameMode,
  GameStatus,
  MovementInput,
  MovementPriorityInput,
  PlayerColor,
  Position,
  PowerUpType,
  TerrainType,
  WorldPosition,
} from '@transcendence/shared';

import type { ResolvedGameSettings } from '../config/game-settings.js';

export interface GameBoard {
  id: string;
  width: number;
  height: number;
  tiles: TerrainType[][];
  spawnPoints: Record<number, Position>;
}

export interface GamePlayer {
  id: string;
  userId?: string;
  displayName: string;
  color: PlayerColor;
  isBot: boolean;

  position: WorldPosition;
  alive: boolean;
  /** Engine time when the player died; set by the victory system. */
  eliminatedAtMs?: number;
  /** Other players killed with this player's bombs (suicides do not count). */
  kills: number;

  speedTilesPerSecond: number;
  bombCapacity: number;
  blastRadius: number;

  activeBombIds: Set<string>;

  /** Effective direction from the last substep (compatibility/diagnostics). */
  movementInput: MovementInput;
  /** Held movement keys ordered from highest to lowest priority. */
  movementPriorities: MovementPriorityInput;

  /** Server-side pilot state for active practice bots. */
  botBrainState?: BotBrainState;
  botLastPosition?: WorldPosition;
  botBombSeq?: number;
}

export interface BombState {
  id: string;
  ownerId: string;

  // Integer tile coordinates occupied by the bomb.
  position: Position;

  placedAtMs: number;
  detonateAtMs: number;
  blastRadius: number;

  // Players already overlapping the tile at placement time who may walk out.
  passThroughPlayerIds: Set<string>;
}

export interface ActiveExplosionState {
  id: string;
  /** Player who placed the bomb: the owner of any kill. */
  ownerId: string;
  cells: Position[];
  expiresAtMs: number;
}

export interface PowerUpState {
  id: string;
  type: PowerUpType;
  position: Position;
}

export interface OvertimeState {
  /** Exact engine timestamp when regulation time expired. */
  startedAtMs: number;
  /** Interior tiles ordered in an inward spiral toward the center. */
  tileOrder: Position[];
  /** Index of the next tile scheduled to close. */
  nextTileIndex: number;
}

export interface GameSession {
  id: string;
  mode: GameMode;
  status: GameStatus;

  board: GameBoard;
  players: Map<string, GamePlayer>;
  bombs: Map<string, BombState>;
  explosions: Map<string, ActiveExplosionState>;
  powerUps: Map<string, PowerUpState>;

  settings: ResolvedGameSettings;

  createdAtMs: number;
  startedAtMs: number | null;
  finishedAtMs: number | null;

  winnerId: string | null;
  overtime: OvertimeState | null;
}
