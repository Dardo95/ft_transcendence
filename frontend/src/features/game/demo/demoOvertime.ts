/**
 * Client-side sudden-death overtime wall-closing simulation for the local demo mode.
 */

import {
  GAME_DEFAULTS,
  createOvertimeSpiral,
  pickOvertimeCorner,
  type GamePlayerSnapshot,
  type Position,
} from '@transcendence/shared';

import type { DemoWorld } from './demoWorld';

/**
 * Mirrors the backend `overtime-system` spiral wall-closing cadence for demo mode.
 */
export class DemoOvertime {
  private readonly world: DemoWorld;
  private readonly mapId: string;
  private tileOrder: Position[] = [];
  private nextTileIndex = 0;
  private startedAtMs: number | null = null;
  private active = false;

  constructor(world: DemoWorld, mapId: string) {
    this.world = world;
    this.mapId = mapId;
  }

  /** Returns `true` once the match duration has elapsed and overtime is active. */
  get isOvertime(): boolean {
    return this.active;
  }

  /** Closes all walls due by `nowMs` (catching up on late ticks) and returns killed player IDs. */
  update(nowMs: number, players: readonly GamePlayerSnapshot[]): string[] {
    if (!this.active) {
      if (nowMs < GAME_DEFAULTS.matchDurationMs) {
        return [];
      }

      this.start();
      this.active = true;
    }

    const killedPlayerIds: string[] = [];

    while (this.nextTileIndex < this.tileOrder.length) {
      const dueAtMs =
        (this.startedAtMs ?? 0) +
        GAME_DEFAULTS.overtimeFirstWallDelayMs +
        this.nextTileIndex * GAME_DEFAULTS.overtimeWallIntervalMs;

      if (nowMs < dueAtMs) {
        break;
      }

      const position = this.tileOrder[this.nextTileIndex];
      this.nextTileIndex++;
      killedPlayerIds.push(
        ...this.world.closeWall(position.x, position.y, players)
      );
    }

    return killedPlayerIds;
  }

  private start(): void {
    const map = this.world.map;

    this.startedAtMs = GAME_DEFAULTS.matchDurationMs;
    this.nextTileIndex = 0;
    // All interior tiles are part of the spiral, matching backend overtime-system
    // (which also overwrites INDESTRUCTIBLE tiles with WALL).
    this.tileOrder = createOvertimeSpiral(
      map[0]?.length ?? 0,
      map.length,
      pickOvertimeCorner(this.mapId)
    );
  }
}
