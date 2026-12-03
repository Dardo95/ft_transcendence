import type { GamePlayerSnapshot } from '@transcendence/shared';
import { GAME_DEFAULTS } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import {
  increasedHudStats,
  nextHudGate,
  type HudGateInputs,
  type HudGateState,
} from '../hud/hudGate';
import { DemoPilot } from '../input/demoPilot';
import { TileType } from '../map/types';
import { DemoWorld } from './demoWorld';

/**
 * Integración de la demo: enhebra `detonate → collect →
 * applyPowerUp → hudGate → DemoPilot`, la cadena del power-up
 * de velocidad que ningún spec unitario cubre por sí solo.
 */

/** Pasillo de `width` columnas: muros en los extremos y alrededor. */
function corridorMap(width: number, crateAt?: number): number[][] {
  const middle = Array.from({ length: width }, (_, x) => {
    if (x === 0 || x === width - 1) {
      return TileType.WALL;
    }

    return x === crateAt ? TileType.BLOCK : TileType.FLOOR;
  });

  return [
    Array.from({ length: width }, () => TileType.WALL),
    middle,
    Array.from({ length: width }, () => TileType.WALL),
  ];
}

function playerAt(
  position: { x: number; y: number },
  speed: number
): GamePlayerSnapshot {
  return {
    id: 'bren',
    displayName: 'Bren',
    isBot: false,
    position: { ...position },
    alive: true,
    bombCapacity: GAME_DEFAULTS.defaultBombCapacity,
    blastRadius: GAME_DEFAULTS.defaultBlastRadius,
    speed,
  };
}

/** RNG determinista: drop garantizado y tipo SPEED. */
function seqRng(values: number[]): () => number {
  let index = 0;
  return () => values[index++ % values.length];
}

const HUD_BASE: HudGateState = {
  second: 0,
  ownBombs: 0,
  aliveCount: 1,
  localId: 'bren',
  localAlive: true,
  capacity: GAME_DEFAULTS.defaultBombCapacity,
  blast: GAME_DEFAULTS.defaultBlastRadius,
  speed: GAME_DEFAULTS.defaultSpeedTilesPerSecond,
  isOvertime: false,
};

const HUD_INPUTS: HudGateInputs = {
  players: [],
  bombs: [],
  localId: 'bren',
  elapsedMs: 0,
  isOvertime: false,
};

/** Avance horizontal durante un segundo de ticks de 16 ms. */
function distanceOver1s(speed: number): number {
  const world = new DemoWorld(corridorMap(20));
  const players = [playerAt({ x: 1.5, y: 1.5 }, speed)];
  const pilot = new DemoPilot(world, players, 'bren');
  const startX = players[0].position.x;

  pilot.setMovement({ up: false, down: false, left: false, right: true });

  for (let step = 0; step < 62; step++) {
    pilot.update(step * 16, 16);
  }

  return players[0].position.x - startX;
}

describe('speed power-up flow', () => {
  it('carries a dropped speed power-up into the HUD', () => {
    // La caja de (5,1) la quema la bomba de (4,1) y suelta el drop.
    const world = new DemoWorld(corridorMap(20, 5), {
      random: seqRng([0, 0.9]),
    });
    const position = { x: 5.5, y: 1.5 };
    const baseSpeed = GAME_DEFAULTS.defaultSpeedTilesPerSecond;
    const bren = playerAt(position, baseSpeed);

    world.detonate({ position: { x: 4, y: 1 }, blastRadius: 2 });

    expect(world.getPowerUps()).toHaveLength(1);
    expect(world.getPowerUps()[0]?.type).toBe('SPEED');

    world.collect([bren], [], 1_000);

    expect(bren.speed).toBe(4.5);
    expect(world.getPowerUps()).toHaveLength(0);
    expect(world.consumePowerUpsChanged()).toBe(true);

    const next = nextHudGate(HUD_BASE, { ...HUD_INPUTS, players: [bren] });

    if (!next) {
      throw new Error('[powerUpFlow] expected a HUD update');
    }

    expect(next.speed).toBe(4.5);
    expect(increasedHudStats(HUD_BASE, next)).toEqual(['speed']);
  });

  it('moves proportionally faster with the boost', () => {
    // 62 ticks de 16 ms = 992 ms: 4 tiles/s → 3.968 tiles.
    const baseSpeed = GAME_DEFAULTS.defaultSpeedTilesPerSecond;
    const boostedSpeed = baseSpeed + GAME_DEFAULTS.speedPowerUpIncrement;
    const base = distanceOver1s(baseSpeed);
    const boosted = distanceOver1s(boostedSpeed);

    expect(base).toBeCloseTo(3.968, 3);
    expect(boosted).toBeCloseTo(4.464, 3);
    expect(boosted / base).toBeCloseTo(1.125, 5);
  });
});
