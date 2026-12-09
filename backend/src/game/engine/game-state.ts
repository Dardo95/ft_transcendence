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

  /** Dirección efectiva del último subpaso (compatibilidad/diagnóstico). */
  movementInput: MovementInput;
  /** Teclas mantenidas, de la más prioritaria a la menos prioritaria. */
  movementPriorities: MovementPriorityInput;

  /** Estado interno del piloto de servidor para bots activos en práctica. */
  botBrainState?: BotBrainState;
  botLastPosition?: WorldPosition;
  botBombSeq?: number;
}

export interface BombState {
  id: string;
  ownerId: string;

  // Coordenadas enteras de la casilla que ocupa.
  position: Position;

  placedAtMs: number;
  detonateAtMs: number;
  blastRadius: number;

  // Jugadores que ya estaban dentro de la bomba
  // cuando apareció y pueden salir de ella.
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
  /** Momento exacto en que se agotó el tiempo reglamentario. */
  startedAtMs: number;
  /** Casillas interiores ordenadas en espiral, desde fuera hacia el centro. */
  tileOrder: Position[];
  /** Índice de la próxima casilla que debe cerrarse. */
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
