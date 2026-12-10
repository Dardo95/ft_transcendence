import { describe, expect, it } from 'vitest';

import { directionFromDelta } from './types';

describe('directionFromDelta', () => {
  it('returns null when there is no movement', () => {
    expect(directionFromDelta(0, 0)).toBeNull();
    expect(directionFromDelta(0.0005, -0.0005)).toBeNull();
  });

  it('maps horizontal movement to LEFT/RIGHT', () => {
    expect(directionFromDelta(1, 0)).toBe('RIGHT');
    expect(directionFromDelta(-1, 0)).toBe('LEFT');
  });

  it('maps vertical movement to UP/DOWN', () => {
    expect(directionFromDelta(0, 1)).toBe('DOWN');
    expect(directionFromDelta(0, -1)).toBe('UP');
  });

  it('uses the dominant axis for diagonal movement', () => {
    expect(directionFromDelta(2, 1)).toBe('RIGHT');
    expect(directionFromDelta(-2, 1)).toBe('LEFT');
    expect(directionFromDelta(1, 2)).toBe('DOWN');
    expect(directionFromDelta(1, -2)).toBe('UP');
  });

  it('treats equal diagonal movement as horizontal', () => {
    expect(directionFromDelta(1, 1)).toBe('RIGHT');
    expect(directionFromDelta(-1, 1)).toBe('LEFT');
  });
});
