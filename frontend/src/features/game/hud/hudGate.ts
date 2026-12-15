/**
 * Lightweight HUD change-detection gate to avoid rebuilding `HudModel` every frame.
 */
import type { BombSnapshot, GamePlayerSnapshot } from '@transcendence/shared';

/** Visible HUD primitives compared each tick before rebuilding the full model. */
export interface HudGateState {
  second: number;
  ownBombs: number;
  aliveCount: number;
  localId: string | null;
  localAlive: boolean;
  capacity: number;
  blast: number;
  speed: number;
  isOvertime: boolean;
}

export interface HudGateInputs {
  players: readonly GamePlayerSnapshot[];
  bombs: readonly BombSnapshot[];
  localId: string | null;
  elapsedMs: number;
  isOvertime: boolean;
}

/** Local player stats that power-ups can upgrade. */
export type HudStatKey = 'capacity' | 'blast' | 'speed';

/**
 * Returns the stat keys that increased since the previous tick to drive HUD flash highlights.
 */
export function increasedHudStats(
  previous: Pick<HudGateState, 'capacity' | 'blast' | 'speed'>,
  next: Pick<HudGateState, 'capacity' | 'blast' | 'speed'>
): HudStatKey[] {
  const increased: HudStatKey[] = [];

  if (next.capacity > previous.capacity) {
    increased.push('capacity');
  }

  if (next.blast > previous.blast) {
    increased.push('blast');
  }

  if (next.speed > previous.speed) {
    increased.push('speed');
  }

  return increased;
}

/**
 * Returns the next gate state if any visible HUD value changed, or `null` to skip a redraw.
 * Comparing primitives at 60 Hz avoids rebuilding `HudModel` on unchanged frames (F-09).
 */
export function nextHudGate(
  prev: HudGateState,
  inputs: HudGateInputs
): HudGateState | null {
  const { players, bombs, localId, elapsedMs, isOvertime } = inputs;
  const second = Math.floor(elapsedMs / 1000);

  let ownBombs = 0;
  let aliveCount = 0;
  let localAlive = false;
  let capacity = 0;
  let blast = 0;
  let speed = 0;

  for (const player of players) {
    if (player.alive) {
      aliveCount++;
    }

    if (localId === null) {
      // Spectator mode: aggregate all players so any stat change refreshes the HUD.
      capacity += player.bombCapacity;
      blast += player.blastRadius;
      speed += player.speed;
    } else if (player.id === localId) {
      localAlive = player.alive;
      capacity = player.bombCapacity;
      blast = player.blastRadius;
      speed = player.speed;
    }
  }

  for (const bomb of bombs) {
    if (localId === null || bomb.ownerId === localId) {
      ownBombs++;
    }
  }

  const changed =
    second !== prev.second ||
    ownBombs !== prev.ownBombs ||
    aliveCount !== prev.aliveCount ||
    localId !== prev.localId ||
    localAlive !== prev.localAlive ||
    capacity !== prev.capacity ||
    blast !== prev.blast ||
    speed !== prev.speed ||
    isOvertime !== prev.isOvertime;

  if (!changed) {
    return null;
  }

  return {
    second,
    ownBombs,
    aliveCount,
    localId,
    localAlive,
    capacity,
    blast,
    speed,
    isOvertime,
  };
}
