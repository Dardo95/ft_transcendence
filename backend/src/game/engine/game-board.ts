/** Mutable game board creation and tile terrain query/mutation helpers. */
import type { Position, TerrainType } from '@transcendence/shared';

import type { LoadedMap } from '../maps/map-loader.js';
import type { GameBoard } from './game-state.js';

/** Deep-copies a loaded map's tiles and spawn points so sessions never share mutable board state. */
export function createGameBoard(map: LoadedMap): GameBoard {
  const spawnPoints: Record<number, Position> = {};

  for (const [id, position] of Object.entries(map.spawnPoints)) {
    spawnPoints[Number(id)] = { ...position };
  }

  return {
    id: map.id,
    width: map.width,
    height: map.height,
    tiles: map.tiles.map((row) => [...row]),
    spawnPoints,
  };
}

/** Returns true if integer coordinates (x, y) fall within board bounds. */
export function isInsideBoard(board: GameBoard, x: number, y: number): boolean {
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    x >= 0 &&
    y >= 0 &&
    x < board.width &&
    y < board.height
  );
}

/** Returns the terrain type at (x, y), or null when out of bounds. */
export function getTerrainAt(
  board: GameBoard,
  x: number,
  y: number
): TerrainType | null {
  if (!isInsideBoard(board, x, y)) {
    return null;
  }

  return board.tiles[y][x];
}

/** Returns true if the tile is floor terrain; bomb collisions are checked separately. */
export function isWalkableTile(
  board: GameBoard,
  x: number,
  y: number
): boolean {
  return getTerrainAt(board, x, y) === 'FLOOR';
}

/** Replaces a destructible wall at (x, y) with floor and returns true if destroyed. */
export function destroyDestructibleWallAt(
  board: GameBoard,
  x: number,
  y: number
): boolean {
  if (getTerrainAt(board, x, y) !== 'DESTRUCTIBLE') {
    return false;
  }

  board.tiles[y][x] = 'FLOOR';
  return true;
}
