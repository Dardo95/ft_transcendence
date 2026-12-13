/** Core fixed-timestep simulation engine advancing a game session by one tick. */
import { GAME_DEFAULTS } from '../config/game-defaults.js';
import type { GameSession, PowerUpState } from './game-state.js';

import { updatePracticeBots } from './bot-system.js';
import { updatePlayerMovement } from './movement-system.js';

import { updateBombsAndExplosions } from './explosion-system.js';

import {
  collectPowerUps,
  spawnPowerUpsFromDestroyedWalls,
} from './powerup-system.js';

import { checkGameOutcome } from './victory-system.js';
import { updateOvertime } from './overtime-system.js';

import type { ExplosionUpdateResult } from './explosion-system.js';
import type { CollectedPowerUp } from './powerup-system.js';
import type { GameOutcomeUpdate } from './victory-system.js';
import type { OvertimeUpdateResult } from './overtime-system.js';

export interface GameTickResult {
  /** True when the countdown finished on this tick. */
  started: boolean;

  /** Bomb detonations, wall destructions, and kills processed on this tick. */
  explosions: ExplosionUpdateResult | null;

  /** Power-ups spawned from destroyed walls on this tick. */
  spawnedPowerUps: PowerUpState[];

  /** Power-ups collected by players on this tick. */
  collectedPowerUps: CollectedPowerUp[];

  /** Victory/draw check result for this tick. */
  outcome: GameOutcomeUpdate | null;

  /** Overtime transition and walls closed on this tick. */
  overtime: OvertimeUpdateResult | null;
}

function emptyTickResult(started = false): GameTickResult {
  return {
    started,
    explosions: null,
    spawnedPowerUps: [],
    collectedPowerUps: [],
    outcome: null,
    overtime: null,
  };
}

export class GameEngine {
  /**
   * Advances a session by one fixed simulation step.
   * deltaSeconds must be the fixed step from GameLoop, not client-measured time.
   */
  tick(
    session: GameSession,
    nowMs: number,
    deltaSeconds: number
  ): GameTickResult {
    if (!Number.isFinite(nowMs)) {
      throw new RangeError('nowMs must be finite');
    }

    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
      throw new RangeError('deltaSeconds must be finite and positive');
    }

    if (session.status === 'FINISHED') {
      return emptyTickResult();
    }

    // 1. Handle countdown phase.
    if (session.status === 'COUNTDOWN') {
      const startAtMs = session.createdAtMs + GAME_DEFAULTS.countdownMs;

      if (nowMs < startAtMs) {
        return emptyTickResult();
      }

      session.status = 'RUNNING';
      session.startedAtMs = startAtMs;

      // Gameplay begins on the next fixed tick.
      return emptyTickResult(true);
    }

    if (session.status !== 'RUNNING' && session.status !== 'OVERTIME') {
      return emptyTickResult();
    }

    // 2. Step active practice bots and continuous player movement.
    updatePracticeBots(session, nowMs);
    updatePlayerMovement(session, deltaSeconds);

    // 3. Process detonations, chain reactions, wall destruction, and hits.
    const explosions = updateBombsAndExplosions(session, nowMs);

    // 4. Check bomb-induced kills first so a decided match never enters overtime.
    const outcomeBeforeOvertime = checkGameOutcome(session, nowMs);

    if (outcomeBeforeOvertime.finished) {
      return {
        started: false,
        explosions,
        spawnedPowerUps: [],
        collectedPowerUps: [],
        outcome: outcomeBeforeOvertime,
        overtime: null,
      };
    }

    // 5. Trigger overtime once regulation time expires and close walls inward in a spiral.
    const overtime = updateOvertime(session, nowMs);

    // Re-check outcome only if overtime walls crushed at least one player.
    const overtimeOutcome =
      overtime.killedPlayerIds.length > 0
        ? checkGameOutcome(session, nowMs)
        : null;
    const outcome = overtimeOutcome ?? outcomeBeforeOvertime;

    if (outcome.finished) {
      return {
        started: false,
        explosions,
        spawnedPowerUps: [],
        collectedPowerUps: [],
        outcome,
        overtime,
      };
    }

    // 6. Spawn power-ups on destroyed walls (overtime walls overwrite floor, preventing drops).
    const spawnedPowerUps = spawnPowerUpsFromDestroyedWalls(
      session,
      explosions.destroyedWalls
    );

    // 7. Collect power-ups for living players.
    const collectedPowerUps = collectPowerUps(session);

    return {
      started: false,
      explosions,
      spawnedPowerUps,
      collectedPowerUps,
      outcome,
      overtime,
    };
  }
}
