import { TILE_SIZE } from '../map/TileMap';

/**
 * Profundidad de dibujo (Y-sort) dentro de `worldLayer`: gana
 * quien pisa más abajo en el tablero, como en una escena con
 * perspectiva. Solo cambia el orden de pintado de Pixi; no hay
 * coste por frame más allá de su sorteo.
 */

/**
 * Borde inferior de la casilla `y` en píxeles de escena: la
 * profundidad de un tile (caja, muro u obstáculo).
 */
export function tileDepth(y: number): number {
  return (y + 1) * TILE_SIZE;
}

/** Decoración sobre su casilla: sobre el tile, bajo el jugador. */
export function decorDepth(y: number): number {
  return tileDepth(y) + 0.5;
}

/**
 * Profundidad de una entidad (jugador): sus pies (`renderedY +
 * TILE_SIZE / 2`) más un margen de medio tile.
 *
 * El margen cubre la fila este/oeste: `PLAYER_HALF_SIZE = 0.3`
 * desplaza el centro dentro de la fila, así que con solo 1 px
 * de desempate la caja vecina tapaba al jugador pegado al borde
 * norte. Medio tile gana siempre en la misma fila y, contra la
 * caja del norte, el jugador queda por detrás: pegado al sur
 * le sobra exactamente medio tile menos la colisión (0.3).
 */
export function entityDepth(renderedY: number): number {
  return renderedY + TILE_SIZE;
}
