import {
  GAME_DEFAULTS,
  MAX_SPEED_LEVEL,
  tilesPerSecondToSpeedLevel,
} from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import { speedTilesPerSecond } from './types';

const BASE = GAME_DEFAULTS.defaultSpeedTilesPerSecond;
const STEP = GAME_DEFAULTS.speedPowerUpIncrement;

describe('speedTilesPerSecond', () => {
  it('maps lobby level 1 to the engine default speed', () => {
    expect(speedTilesPerSecond(1)).toBe(BASE);
  });

  it('increments by speedPowerUpIncrement per level up to the max level', () => {
    expect(speedTilesPerSecond(2)).toBe(BASE + STEP);
    expect(speedTilesPerSecond(3)).toBe(BASE + STEP * 2);
    expect(speedTilesPerSecond(MAX_SPEED_LEVEL)).toBe(
      GAME_DEFAULTS.maxSpeedTilesPerSecond
    );
    expect(speedTilesPerSecond(MAX_SPEED_LEVEL + 5)).toBe(
      GAME_DEFAULTS.maxSpeedTilesPerSecond
    );
  });

  it('round-trips engine tiles/s back to integer speed levels', () => {
    expect(tilesPerSecondToSpeedLevel(BASE)).toBe(1);
    expect(tilesPerSecondToSpeedLevel(BASE + STEP)).toBe(2);
    expect(
      tilesPerSecondToSpeedLevel(GAME_DEFAULTS.maxSpeedTilesPerSecond)
    ).toBe(MAX_SPEED_LEVEL);
  });
});
