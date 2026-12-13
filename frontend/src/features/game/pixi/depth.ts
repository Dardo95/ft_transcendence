/**
 * Y-sort depth helpers for `worldLayer` so entities lower on the board draw
 * in front of tiles and entities above them.
 */

import { TILE_SIZE } from '../map/TileMap';

/** Bottom edge of tile row `y` in scene pixels. */
export function tileDepth(y: number): number {
  return (y + 1) * TILE_SIZE;
}

/** Table decor depth: above its own tile, below players. */
export function decorDepth(y: number): number {
  return tileDepth(y) + 0.5;
}

/**
 * Player entity depth: feet (`renderedY + TILE_SIZE / 2`) plus half a tile.
 *
 * The half-tile margin keeps a player standing near the north edge of a row
 * (`PLAYER_HALF_SIZE = 0.3`) in front of east/west neighbor crates while still
 * sorting behind crates on the row directly south.
 */
export function entityDepth(renderedY: number): number {
  return renderedY + TILE_SIZE;
}
