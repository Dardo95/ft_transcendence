/**
 * Helpers converting authoritative `TerrainType` boards to numeric `TileType` grids and diffing them.
 */

import type { TerrainType } from '@transcendence/shared';

import { TileType } from './types';

const TERRAIN_TO_TILE: Record<TerrainType, TileType> = {
  FLOOR: TileType.FLOOR,
  WALL: TileType.WALL,
  DESTRUCTIBLE: TileType.DESTRUCTIBLE,
  INDESTRUCTIBLE: TileType.INDESTRUCTIBLE,
};

/** Converts an authoritative `TerrainType` grid to numeric `TileType` values for `GameScene`. */
export function boardToTileMap(
  tiles: readonly (readonly TerrainType[])[]
): number[][] {
  return tiles.map((row) =>
    row.map((cell) => TERRAIN_TO_TILE[cell] ?? TileType.FLOOR)
  );
}

/**
 * Compares two numeric tile grids cell by cell so the scene only redraws when
 * a server tick (20 Hz) actually changes terrain (e.g. a crate destroyed into floor).
 */
export function sameBoard(
  a: readonly (readonly number[])[],
  b: readonly (readonly number[])[]
): boolean {
  if (a.length !== b.length) {
    return false;
  }

  for (let y = 0; y < a.length; y++) {
    const rowA = a[y];
    const rowB = b[y];

    if (rowA.length !== rowB.length) {
      return false;
    }

    for (let x = 0; x < rowA.length; x++) {
      if (rowA[x] !== rowB[x]) {
        return false;
      }
    }
  }

  return true;
}
