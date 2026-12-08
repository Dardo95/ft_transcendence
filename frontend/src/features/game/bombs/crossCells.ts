import {
  calculateBombExplosion,
  type Position,
  type TerrainType,
} from '@transcendence/shared';

import { TileType } from '../map/types';

const TILE_TO_TERRAIN: Record<number, TerrainType | null> = {
  [TileType.EMPTY]: null,
  [TileType.FLOOR]: 'FLOOR',
  [TileType.WALL]: 'WALL',
  [TileType.DESTRUCTIBLE]: 'DESTRUCTIBLE',
  [TileType.INDESTRUCTIBLE]: 'INDESTRUCTIBLE',
};

/**
 * Adaptador de compatibilidad para la demo. La propagación real se calcula
 * en shared; aquí solo se traduce el mapa numérico que utiliza PixiJS.
 */
export function crossCellsAt(
  map: number[][],
  origin: Position,
  radius: number
): Position[] {
  const terrain = map.map((row) =>
    row.map((tile) => TILE_TO_TERRAIN[tile] ?? 'WALL')
  );

  return calculateBombExplosion(terrain, {
    id: '__cross-cells-preview__',
    position: origin,
    blastRadius: radius,
  }).cells;
}
