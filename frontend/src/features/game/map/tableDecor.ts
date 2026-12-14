/**
 * Cosmetic table decoration asset list and random picker for indestructible table tiles.
 */

/** Overlay textures drawn on top of `tile_table` tiles, chosen randomly per table. */
export const TABLE_DECOR_URLS = [
  '/game/decor/on-the-table-op-1.png',
  '/game/decor/on-the-table-op-2.png',
  '/game/decor/on-the-table-op-3.png',
  '/game/decor/on-the-table-op-4.png',
  '/game/decor/on-the-table-op-5.png',
  '/game/decor/on-the-table-op-6.png',
  '/game/decor/on-the-table-op-7.png',
  '/game/decor/on-the-table-op-8.png',
  '/game/decor/on-the-table-op-9.png',
  '/game/decor/on-the-table-op-10.png',
] as const;

/** Picks a random decor index (cosmetic only, so clients do not need to match). */
export function pickTableDecorIndex(rng: () => number = Math.random): number {
  return Math.floor(rng() * TABLE_DECOR_URLS.length);
}
