import type { BombSnapshot, GamePlayerSnapshot } from '@transcendence/shared';

/** Estado visible que el tick compara sin reconstruir el modelo. */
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

/** Stats locales que un power-up puede mejorar. */
export type HudStatKey = 'capacity' | 'blast' | 'speed';

/**
 * Stats que subieron respecto al estado anterior. La lista es
 * la que decide qué caja del HUD se resalta: cada power-up
 * solo mejora su propio stat (dos recogidas en el mismo tick
 * podrían devolver más de uno).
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
 * Devuelve el próximo estado del gate si algo visible cambió,
 * o `null` si el HUD no necesita repintarse.
 *
 * Comparar primitivos a 60 Hz es gratis; `buildHudModel` solo
 * se construye cuando cambia reloj, bombas propias, vivos o
 * stats del jugador local (regla de rendimiento de F-09).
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
