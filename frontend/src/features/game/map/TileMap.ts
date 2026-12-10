import { TileType } from './types';

export const TILE_SIZE = 64;

/**
 * Textura de las casillas que la muerte súbita convierte en muro.
 * Se pinta en la capa superior de `GameScene` (por encima de todo),
 * así que no participa en la selección por cara de `getWallTexture`.
 */
export const OVERTIME_WALL_TEXTURE = 'the-wall-down.png';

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
 * - piso a izq y dcha (pared vertical que parte el mapa, como la
 *   columna central del map3) → `tile_wall` (lisa)
 * - piso abajo  → `the-wall-up`   (banda abajo)
 * - piso arriba → `tile_wall`     (liso)
 * - piso dcha   → `the-wall-left` (banda dcha)
 * - piso izq    → `the-wall-right`(banda izq)
 * - sin caras (esquina o muro de borde rodeado) → `tile_wall` (liso)
 *
 * Las casillas que cierra el overtime no pasan por aquí: usan
 * `OVERTIME_WALL_TEXTURE` en la capa superior de la escena.
 *
 * "Cara" es un vecino dentro del mapa que no es muro. Con varias
 * caras (laberinto de map3) la prioridad es izq+dcha → abajo →
 * arriba → dcha → izq. Módulo puro (sin pixi) para poder testearlo.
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

  // Pared vertical con piso a ambos lados: se pinta lisa, sin
  // banda (columna central del map3).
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
