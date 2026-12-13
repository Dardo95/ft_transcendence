/**
 * Classifies explosion cell positions into oriented sprite kinds (center, arms, and tips).
 */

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
 * Infers the texture kind for each explosion cell from its neighbors.
 *
 * `ExplosionSnapshot` only provides cell positions (no bomb origin or arm orientation):
 * - neighbors on both axes → `center`
 * - horizontal/vertical arms → end cap or middle segment based on adjacent cells
 * - straight line with no crossing (e.g. walled corridor) → promotes the cell with most neighbors
 * - isolated single cell → `center`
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
      // Isolated cell with no neighbors (degenerate single-tile blast) renders as center.
      kind = 'center';
    }

    return { x: cell.x, y: cell.y, kind };
  });
}
