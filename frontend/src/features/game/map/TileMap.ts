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

/**
 * Textura de una casilla de muro según la cara que da al piso.
 *
 * Cada pieza `the-wall-*` lleva la banda oscura en el lado que
 * marca la unión muro-piso:
 *
 * - piso abajo  → `the-wall-down`  (banda abajo)
 * - piso arriba → `tile_wall`      (liso; `the-wall-up` no se usa)
 * - piso dcha   → `the-wall-left`  (banda dcha)
 * - piso izq    → `the-wall-right` (banda izq)
 * - sin caras (esquina) → `tile_wall` (liso)
 *
 * "Cara" es un vecino dentro del mapa que no es muro. Con varias
 * caras (laberinto de map3) la prioridad es abajo → arriba →
 * dcha → izq. Módulo puro (sin pixi) para poder testearlo.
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

  if (open(x, y + 1)) {
    return 'the-wall-down.png';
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
