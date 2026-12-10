/**
 * Assets que se dibujan encima de la casilla de mesa
 * (`tile_table`): cada tabla elige uno al azar al construir
 * el mapa. Módulo puro (sin pixi) para poder testearlo.
 */
export const TABLE_DECOR_URLS = [
  '/game/decor/on-the-table-op-1.png',
  '/game/decor/on-the-table-op-2.png',
  '/game/decor/on-the-table-op-3.png',
  '/game/decor/on-the-table-op-4.png',
  '/game/decor/on-the-table-op-5.png',
  '/game/decor/on-the-table-op-6.png',
] as const;

/**
 * Índice de decoración para una casilla. `rng` se inyecta en
 * los tests; en el juego cada tabla tira la suya con
 * `Math.random` (las mesas distintas no necesitan coincidir
 * entre clientes: es cosmético).
 */
export function pickTableDecorIndex(rng: () => number = Math.random): number {
  return Math.floor(rng() * TABLE_DECOR_URLS.length);
}
