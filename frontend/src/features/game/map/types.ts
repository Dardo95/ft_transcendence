/**
 * Numeric tile type enum used by the PixiJS tile map renderer.
 */

export const TileType = {
  EMPTY: 0,
  FLOOR: 1,
  WALL: 2,
  DESTRUCTIBLE: 3,
  INDESTRUCTIBLE: 4,
} as const;

export type TileType = (typeof TileType)[keyof typeof TileType];
