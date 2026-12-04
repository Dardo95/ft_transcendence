import { TileType } from './types';

export const TILE_SIZE = 64;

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
