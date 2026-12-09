import {
  PLAYER_COLORS,
  PLAYER_LIMITS,
  type GameMode,
  type GameSettings,
  type PlayerColor,
  type Position,
} from '@transcendence/shared';

import {
  resolveGameSettings,
  type ResolvedGameSettings,
} from '../config/game-settings.js';
import type { LoadedMap } from '../maps/map-loader.js';

import { createGameBoard } from './game-board.js';
import type { GamePlayer, GameSession } from './game-state.js';

import { monotonicNowMs } from './clock.js';

export interface GameSessionPlayerInput {
  /**
   * Identificador del participante en esta partida.
   */
  id: string;

  /**
   * Identificador de la cuenta, si existe.
   * Los bots no tienen cuenta de usuario.
   */
  userId?: string;

  displayName: string;

  /** Preferred character color chosen in the lobby. */
  color?: PlayerColor;
}

export interface CreateGameSessionOptions {
  id: string;
  mode: GameMode;
  map: LoadedMap;

  /**
   * Participantes humanos.
   * En PRACTICE debe haber exactamente uno:
   * el bot se crea automáticamente.
   */
  players: GameSessionPlayerInput[];

  /** Ajustes de partida elegidos en el lobby. */
  settings?: GameSettings;

  /**
   * Permite fijar el tiempo durante las pruebas.
   */
  nowMs?: number;
}

const BOT_DISPLAY_NAME = 'Bot';

function validatePlayers(
  mode: GameMode,
  players: GameSessionPlayerInput[]
): void {
  if (mode === 'PRACTICE') {
    if (players.length !== 1) {
      throw new Error('Practice mode requires exactly one human player');
    }

    return;
  }

  if (
    players.length < PLAYER_LIMITS.minPlayersPerMatch ||
    players.length > PLAYER_LIMITS.maxPlayersPerMatch
  ) {
    throw new Error(
      `${mode} mode requires between ${PLAYER_LIMITS.minPlayersPerMatch} and ${PLAYER_LIMITS.maxPlayersPerMatch} players`
    );
  }
}

function getSpawnOrder(playerCount: number): number[] {
  switch (playerCount) {
    case PLAYER_LIMITS.minPlayersPerMatch:
      // Posiciones opuestas del tablero.
      return [1, 4];

    case PLAYER_LIMITS.maxPlayersPerMatch - 1:
      return [1, 2, 3];

    case PLAYER_LIMITS.maxPlayersPerMatch:
      return [1, 2, 3, 4];

    default:
      throw new Error(`Unsupported player count: ${playerCount}`);
  }
}

function createPlayer(
  input: GameSessionPlayerInput,
  color: PlayerColor,
  spawnPoint: Position,
  isBot: boolean,
  settings: ResolvedGameSettings
): GamePlayer {
  return {
    id: input.id,
    ...(input.userId ? { userId: input.userId } : {}),
    displayName: input.displayName,
    color,
    isBot,

    // Aparecer en el centro de la casilla.
    position: {
      x: spawnPoint.x + 0.5,
      y: spawnPoint.y + 0.5,
    },

    alive: true,

    speedTilesPerSecond: settings.speedTilesPerSecond,
    bombCapacity: settings.bombCapacity,
    blastRadius: settings.blastRadius,

    activeBombIds: new Set<string>(),
    kills: 0,

    movementInput: {
      up: false,
      down: false,
      left: false,
      right: false,
    },
    movementPriorities: [],
  };
}

export function createGameSession(
  options: CreateGameSessionOptions
): GameSession {
  const { id, mode, map, players } = options;

  if (!id.trim()) {
    throw new Error('Game session ID cannot be empty');
  }

  if (!map.id) {
    throw new Error('Map ID cannot be empty');
  }

  validatePlayers(mode, players);

  const settings = resolveGameSettings(options.settings);

  // Evita participantes duplicados.
  const participantIds = players.map((player) => player.id);

  if (
    participantIds.some((participantId) => !participantId.trim()) ||
    new Set(participantIds).size !== participantIds.length
  ) {
    throw new Error('Player IDs must be non-empty and unique');
  }

  if (players.some((player) => !player.displayName.trim())) {
    throw new Error('Player display names cannot be empty');
  }

  // El bot se genera exclusivamente en el servidor.
  const roster: Array<{
    input: GameSessionPlayerInput;
    isBot: boolean;
  }> = players.map((player) => ({
    input: player,
    isBot: false,
  }));

  if (mode === 'PRACTICE') {
    for (let botIndex = 1; botIndex <= settings.botCount; botIndex++) {
      const botId =
        settings.botCount === 1 ? `${id}:bot` : `${id}:bot:${botIndex}`;

      if (participantIds.includes(botId)) {
        throw new Error('Bot ID conflicts with a player ID');
      }

      roster.push({
        input: {
          id: botId,
          displayName:
            settings.botCount === 1
              ? BOT_DISPLAY_NAME
              : `${BOT_DISPLAY_NAME} ${botIndex}`,
        },
        isBot: true,
      });
    }
  }

  const spawnOrder = getSpawnOrder(roster.length);
  const usedColors = new Set<PlayerColor>();
  const sessionPlayers = new Map<string, GamePlayer>();

  roster.forEach(({ input, isBot }, index) => {
    const spawnId = spawnOrder[index];
    const spawnPosition = map.spawnPoints[spawnId];

    if (!spawnPosition) {
      throw new Error(`Map ${map.id} is missing spawn point ${spawnId}`);
    }

    const { x, y } = spawnPosition;
    const terrain = map.tiles[y]?.[x];

    if (terrain !== 'FLOOR') {
      throw new Error(`Spawn point ${spawnId} is not on floor`);
    }

    const requested = !isBot ? input.color : undefined;
    const color =
      requested && !usedColors.has(requested)
        ? requested
        : (PLAYER_COLORS.find((c) => !usedColors.has(c)) ?? PLAYER_COLORS[0]);
    usedColors.add(color);

    sessionPlayers.set(
      input.id,
      createPlayer(input, color, spawnPosition, isBot, settings)
    );
  });

  return {
    id,
    mode,
    status: 'COUNTDOWN',

    board: createGameBoard(map),
    players: sessionPlayers,
    settings,

    bombs: new Map(),
    explosions: new Map(),
    powerUps: new Map(),

    createdAtMs: options.nowMs ?? monotonicNowMs(),
    startedAtMs: null,
    finishedAtMs: null,

    winnerId: null,
    overtime: null,
  };
}
