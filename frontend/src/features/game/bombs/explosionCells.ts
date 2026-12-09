import type { Position } from '@transcendence/shared';

export type ExplosionCellKind =
  | 'center'
  | 'horizontalLeft'
  | 'horizontalBetween'
  | 'horizontalRight'
  | 'verticalUp'
  | 'verticalBetween'
  | 'verticalDown';

export interface ClassifiedExplosionCell extends Position {
  kind: ExplosionCellKind;
}

function tileKey(x: number, y: number): string {
  return `${x},${y}`;
}

/**
 * Clasifica cada celda de una explosión para elegir su textura.
 *
 * `ExplosionSnapshot` solo trae las posiciones (la forma en cruz),
 * sin indicar dónde estaba la bomba ni la orientación, así que se
 * infiere de la geometría:
 * - vecinos en ambos ejes → centro
 * - brazo horizontal → extremo izquierdo, medio o extremo derecho
 *   según los vecinos presentes en el eje
 * - brazo vertical → extremo superior, medio o extremo inferior
 * - sin centro aparente (línea recta, muros a los lados) → se
 *   promueve la celda con más vecinos
 * - celda aislada sin vecinos → centro
 */

export function classifyExplosionCells(
  cells: readonly Position[]
): ClassifiedExplosionCell[] {
  const present = new Set(cells.map((cell) => tileKey(cell.x, cell.y)));

  const neighbors = cells.map((cell) => {
    const horizontal =
      (present.has(tileKey(cell.x - 1, cell.y)) ? 1 : 0) +
      (present.has(tileKey(cell.x + 1, cell.y)) ? 1 : 0);
    const vertical =
      (present.has(tileKey(cell.x, cell.y - 1)) ? 1 : 0) +
      (present.has(tileKey(cell.x, cell.y + 1)) ? 1 : 0);

    return { horizontal, vertical };
  });

  const hasCenter = neighbors.some(
    (item) => item.horizontal > 0 && item.vertical > 0
  );

  let promotedIndex = -1;

  if (!hasCenter && cells.length > 0) {
    let best = -1;

    for (let index = 0; index < cells.length; index++) {
      const total = neighbors[index].horizontal + neighbors[index].vertical;

      if (total > best) {
        best = total;
        promotedIndex = index;
      }
    }
  }

  return cells.map((cell, index) => {
    const { horizontal, vertical } = neighbors[index];
    let kind: ExplosionCellKind;

    if (index === promotedIndex || (horizontal > 0 && vertical > 0)) {
      kind = 'center';
    } else if (vertical > 0) {
      const up = present.has(tileKey(cell.x, cell.y - 1));
      const down = present.has(tileKey(cell.x, cell.y + 1));

      if (up && down) {
        kind = 'verticalBetween';
      } else if (down) {
        kind = 'verticalUp';
      } else {
        kind = 'verticalDown';
      }
    } else if (horizontal > 0) {
      const left = present.has(tileKey(cell.x - 1, cell.y));
      const right = present.has(tileKey(cell.x + 1, cell.y));

      if (left && right) {
        kind = 'horizontalBetween';
      } else if (right) {
        kind = 'horizontalLeft';
      } else {
        kind = 'horizontalRight';
      }
    } else {
      // Celda sin vecinos (entrada degenerada): explosión de una
      // sola casilla → centro.
      kind = 'center';
    }

    return { x: cell.x, y: cell.y, kind };
  });
}
