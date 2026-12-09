import type { Position } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import {
  classifyExplosionCells,
  type ExplosionCellKind,
} from './explosionCells';

function kindAt(
  cells: readonly Position[],
  x: number,
  y: number
): ExplosionCellKind | undefined {
  return classifyExplosionCells(cells).find(
    (cell) => cell.x === x && cell.y === y
  )?.kind;
}

const cross: Position[] = [
  { x: 5, y: 5 },
  { x: 4, y: 5 },
  { x: 6, y: 5 },
  { x: 5, y: 4 },
  { x: 5, y: 6 },
];

describe('classifyExplosionCells', () => {
  it('classifies a full cross', () => {
    expect(kindAt(cross, 5, 5)).toBe('center');
    expect(kindAt(cross, 4, 5)).toBe('horizontalLeft');
    expect(kindAt(cross, 6, 5)).toBe('horizontalRight');
    expect(kindAt(cross, 5, 4)).toBe('verticalUp');
    expect(kindAt(cross, 5, 6)).toBe('verticalDown');
  });

  it('keeps the center when one arm is blocked', () => {
    const blockedTop = cross.filter((cell) => !(cell.x === 5 && cell.y === 4));

    expect(kindAt(blockedTop, 5, 5)).toBe('center');
    expect(kindAt(blockedTop, 5, 6)).toBe('verticalDown');
    expect(kindAt(blockedTop, 4, 5)).toBe('horizontalLeft');
  });

  it('classifies a single cell as center', () => {
    expect(classifyExplosionCells([{ x: 2, y: 3 }])).toEqual([
      { x: 2, y: 3, kind: 'center' },
    ]);
  });

  it('classifies an isolated cell as center next to a cross', () => {
    const withIsolated: Position[] = [...cross, { x: 20, y: 20 }];

    expect(kindAt(withIsolated, 20, 20)).toBe('center');
  });

  it('promotes the middle of a horizontal line', () => {
    const line: Position[] = [
      { x: 7, y: 2 },
      { x: 6, y: 2 },
      { x: 5, y: 2 },
    ];

    expect(kindAt(line, 6, 2)).toBe('center');
    expect(kindAt(line, 5, 2)).toBe('horizontalLeft');
    expect(kindAt(line, 7, 2)).toBe('horizontalRight');
  });

  it('promotes the middle of a vertical line regardless of order', () => {
    const line: Position[] = [
      { x: 9, y: 4 },
      { x: 9, y: 5 },
      { x: 9, y: 6 },
    ];

    expect(kindAt(line, 9, 5)).toBe('center');
    expect(kindAt(line, 9, 4)).toBe('verticalUp');
    expect(kindAt(line, 9, 6)).toBe('verticalDown');
  });

  it('classifies long arms with their tip as the arm axis', () => {
    const longCross: Position[] = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
      { x: 11, y: 10 },
      { x: 10, y: 9 },
    ];

    expect(kindAt(longCross, 10, 10)).toBe('center');
    expect(kindAt(longCross, 9, 10)).toBe('horizontalBetween');
    expect(kindAt(longCross, 8, 10)).toBe('horizontalLeft');
    expect(kindAt(longCross, 11, 10)).toBe('horizontalRight');
    expect(kindAt(longCross, 10, 9)).toBe('verticalUp');
  });

  it('classifies every cell of a long horizontal arm', () => {
    const arm: Position[] = [
      { x: 3, y: 3 },
      { x: 4, y: 3 },
      { x: 5, y: 3 },
      { x: 6, y: 3 },
      { x: 3, y: 4 },
    ];

    expect(kindAt(arm, 3, 3)).toBe('center');
    expect(kindAt(arm, 4, 3)).toBe('horizontalBetween');
    expect(kindAt(arm, 5, 3)).toBe('horizontalBetween');
    expect(kindAt(arm, 6, 3)).toBe('horizontalRight');
    expect(kindAt(arm, 3, 4)).toBe('verticalDown');
  });

  it('classifies every cell of a long vertical arm', () => {
    const arm: Position[] = [
      { x: 7, y: 7 },
      { x: 7, y: 6 },
      { x: 7, y: 5 },
      { x: 7, y: 8 },
    ];

    expect(kindAt(arm, 7, 7)).toBe('center');
    expect(kindAt(arm, 7, 6)).toBe('verticalBetween');
    expect(kindAt(arm, 7, 5)).toBe('verticalUp');
    expect(kindAt(arm, 7, 8)).toBe('verticalDown');
  });
});
