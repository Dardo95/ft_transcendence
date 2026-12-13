/**
 * Tile size constants and pure texture-selection helpers for the arena tile map.
 */

import { TileType } from './types';

export const TILE_SIZE = 64;

/**
 * Texture for sudden-death overtime walls, rendered on the top `GameScene` layer
 * so it bypasses `getWallTexture` neighbor selection.
 */
export const OVERTIME_WALL_TEXTURE = 'the-wall-down.png';

/** Maps a numeric `TileType` to its base sprite texture filename, or `null` for empty tiles. */
export function getTileTexture(tile: number): string | null {
  switch (tile) {
    case TileType.FLOOR:
      return 'tile_floor.png';
    case TileType.WALL:
      return 'tile_wall.png';
    case TileType.DESTRUCTIBLE:
      return 'crate_wood.png';
    case TileType.INDESTRUCTIBLE:
      return 'tile_table.png';
    case TileType.EMPTY:
    default:
      return null;
  }
}

/**
 * Selects a wall tile texture based on which adjacent non-wall face it borders.
 *
 * Each `the-wall-*` asset carries a dark seam along the wall-floor edge:
 * - open left & right (vertical divider, e.g. map3 center column) → `tile_wall.png` (plain)
 * - open below → `the-wall-up.png` (bottom seam)
 * - open above → `tile_wall.png` (plain)
 * - open right → `the-wall-left.png` (right seam)
 * - open left → `the-wall-right.png` (left seam)
 * - no open faces (corner or surrounded border) → `tile_wall.png` (plain)
 *
 * Priority when multiple faces are open: left+right → down → up → right → left.
 */
export function getWallTexture(map: number[][], x: number, y: number): string {
  const height = map.length;
  const width = map[y]?.length ?? 0;
  const open = (tx: number, ty: number): boolean =>
    tx >= 0 &&
    tx < width &&
    ty >= 0 &&
    ty < height &&
    map[ty][tx] !== TileType.WALL;

  // Vertical divider wall with open floor on both sides renders plain (map3 center column).
  if (open(x - 1, y) && open(x + 1, y)) {
    return 'tile_wall.png';
  }

  if (open(x, y + 1)) {
    return 'the-wall-up.png';
  }

  if (open(x, y - 1)) {
    return 'tile_wall.png';
  }

  if (open(x + 1, y)) {
    return 'the-wall-left.png';
  }

  if (open(x - 1, y)) {
    return 'the-wall-right.png';
  }

  return 'tile_wall.png';
}
