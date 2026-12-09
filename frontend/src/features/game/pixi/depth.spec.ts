import { describe, expect, it } from 'vitest';

import { TILE_SIZE } from '../map/TileMap';

import { decorDepth, entityDepth, tileDepth } from './depth';

describe('depth (Y-sort)', () => {
  const boxRow = 5;
  const box = tileDepth(boxRow);

  it('paints each row by the bottom edge of its tile', () => {
    expect(box).toBe((boxRow + 1) * TILE_SIZE);
    expect(tileDepth(boxRow + 1)).toBe(box + TILE_SIZE);
  });

  it('keeps the player behind a box to the north', () => {
    const north = entityDepth((boxRow - 1 + 0.5) * TILE_SIZE);

    expect(north).toBeLessThan(box);
    expect(north).toBeLessThan(decorDepth(boxRow));
  });

  it('paints the player above a box to the south', () => {
    const south = entityDepth((boxRow + 1 + 0.5) * TILE_SIZE);

    expect(south).toBeGreaterThan(box);
  });

  it('breaks the tie in favor of the player east or west', () => {
    const sameRow = entityDepth((boxRow + 0.5) * TILE_SIZE);

    // Misma fila: los bordes inferiores coinciden y gana el
    // jugador (margen de `entityDepth`).
    expect(sameRow).toBe(box + TILE_SIZE / 2);
    expect(sameRow).toBeGreaterThan(box);
    expect(sameRow).toBeGreaterThan(decorDepth(boxRow));
  });

  it('keeps the player above a same-row box even when pressed north', () => {
    // Centro pegado al borde norte de su fila (colisión 0.3
    // tile): con el desempate de 1 px la caja vecina ganaba.
    const pressed = entityDepth(boxRow * TILE_SIZE + 0.3 * TILE_SIZE);

    expect(pressed).toBeGreaterThan(box);
  });

  it('stays behind a box when the player is pressed against it', () => {
    // Pegado por el sur contra la caja de la fila contigua: el
    // margen no alcanza a cruzar el borde de esa fila.
    const pressed = entityDepth((boxRow + 1) * TILE_SIZE - 0.3 * TILE_SIZE);

    expect(pressed).toBeLessThan(tileDepth(boxRow + 1));
  });

  it('orders players from back to front by their feet', () => {
    const north = entityDepth((boxRow - 1 + 0.5) * TILE_SIZE);
    const south = entityDepth((boxRow + 1 + 0.5) * TILE_SIZE);

    expect(south).toBeGreaterThan(north);
  });
});
