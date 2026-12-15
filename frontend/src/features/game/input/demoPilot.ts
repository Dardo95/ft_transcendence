/**
 * Local demo player controller delegating movement, collisions, and explosions
 * to `@transcendence/shared` via `DemoWorld`.
 */

import type {
  BombSnapshot,
  ExplosionSnapshot,
  GamePlayerSnapshot,
  MovementInput,
  MovementPriorityInput,
} from '@transcendence/shared';
import {
  findPlayersHitByExplosions,
  GAME_DEFAULTS,
  movePlayerWithCollisions,
  normalizeMovementPriorities,
  speedLevelToTilesPerSecond,
} from '@transcendence/shared';

import { FUSE_MS } from '../bombs/demoBombs';
import { DemoWorld } from '../demo/demoWorld';

// Cap frame delta to one backend tick (50 ms at 20 Hz) so a suspended tab cannot tunnel through walls.
const MAX_STEP_MS = 1000 / GAME_DEFAULTS.tickRateHz;
const STOPPED: MovementPriorityInput = [];

/** Drives a single player or bot in the local demo world. */
export class DemoPilot {
  private readonly world: DemoWorld;
  private readonly players: GamePlayerSnapshot[];
  private readonly localPlayer: GamePlayerSnapshot;

  private movement: MovementPriorityInput = STOPPED;
  private bombs: BombSnapshot[] = [];
  private explosions: ExplosionSnapshot[] = [];
  private lastNowMs = 0;
  private moved = false;
  private changed = false;
  private nextBombIndex = 0;
  private visualSignature = '';

  constructor(
    world: DemoWorld,
    players: GamePlayerSnapshot[],
    localPlayerId: string
  ) {
    const localPlayer = players.find((player) => player.id === localPlayerId);
    if (!localPlayer) {
      throw new Error(`[DemoPilot] Local player not found: ${localPlayerId}`);
    }

    this.world = world;
    this.players = players;
    this.localPlayer = localPlayer;
    this.syncVisualState(false);
  }

  setMovement(movement: MovementPriorityInput | MovementInput): void {
    this.movement = normalizeMovementPriorities(movement) ?? [];
  }

  /** Keeps the internal clock aligned during paused phases (e.g. countdown). */
  syncTime(nowMs: number): void {
    this.lastNowMs = nowMs;
  }

  /** Places a bomb on the current tile; returns false if rejected. */
  placeBomb(nowMs: number = this.lastNowMs): boolean {
    if (!this.localPlayer.alive || !Number.isFinite(nowMs)) {
      return false;
    }

    this.lastNowMs = nowMs;

    const tile = {
      x: Math.floor(this.localPlayer.position.x),
      y: Math.floor(this.localPlayer.position.y),
    };

    if (
      this.world.getTerrain()[tile.y]?.[tile.x] !== 'FLOOR' ||
      this.world.isBombAt(tile)
    ) {
      return false;
    }

    const activeBombs = this.world.getBombsForOwner(this.localPlayer.id);
    if (activeBombs.length >= this.localPlayer.bombCapacity) {
      return false;
    }

    const bomb: BombSnapshot = {
      id: `${this.localPlayer.id}-bomb-${this.nextBombIndex++}`,
      ownerId: this.localPlayer.id,
      position: tile,
      detonateAt: nowMs + FUSE_MS,
      blastRadius: this.localPlayer.blastRadius,
    };

    this.world.registerBomb(bomb, this.players);
    this.syncVisualState();
    this.changed = true;
    return true;
  }

  getBombs(): readonly BombSnapshot[] {
    return this.bombs;
  }

  getExplosions(): readonly ExplosionSnapshot[] {
    return this.explosions;
  }

  consumeMoved(): boolean {
    const moved = this.moved;
    this.moved = false;
    return moved;
  }

  /** Returns true if this pilot's bombs or explosions changed since the last check. */
  consumeChanged(): boolean {
    const changed = this.changed;
    this.changed = false;
    return changed;
  }

  /** Advances player movement so all pilots can move before resolving blasts. */
  move(deltaMs: number): void {
    if (this.localPlayer.alive) {
      this.moveLocalPlayer(Math.min(deltaMs, MAX_STEP_MS));
    }

    this.world.releasePassThrough(
      this.localPlayer.id,
      this.localPlayer.position
    );
  }

  /** Resolves global detonations, syncs visual state, and applies blast damage. */
  resolve(
    nowMs: number,
    externalExplosions: readonly ExplosionSnapshot[] = []
  ): void {
    this.lastNowMs = nowMs;
    // DemoWorld runs once per timestamp so bombs from all pilots chain together.
    this.world.updateBombsAndExplosions(nowMs);
    this.syncVisualState();
    this.checkDeath(nowMs, externalExplosions);
  }

  /** Moves and resolves in one step (convenience API for tests and isolated use). */
  update(
    nowMs: number,
    deltaMs: number,
    externalExplosions: readonly ExplosionSnapshot[] = []
  ): void {
    this.move(deltaMs);
    this.resolve(nowMs, externalExplosions);
  }

  private moveLocalPlayer(deltaMs: number): void {
    if (!this.localPlayer.alive || this.movement.length === 0) {
      return;
    }

    const result = movePlayerWithCollisions({
      playerId: this.localPlayer.id,
      position: this.localPlayer.position,
      speedTilesPerSecond: speedLevelToTilesPerSecond(this.localPlayer.speed),
      priorities: this.movement,
      deltaSeconds: deltaMs / 1000,
      tiles: this.world.getTerrain(),
      bombs: this.world.getCollisionBombs(),
    });

    this.localPlayer.position.x = result.position.x;
    this.localPlayer.position.y = result.position.y;
    this.moved = this.moved || result.moved;
  }

  private checkDeath(
    nowMs: number,
    externalExplosions: readonly ExplosionSnapshot[]
  ): void {
    if (!this.localPlayer.alive) {
      return;
    }

    const allExplosions = [
      ...this.world.getActiveExplosions(),
      ...externalExplosions.map((explosion) => ({
        id: explosion.id,
        ownerId: 'environment',
        cells: explosion.cells,
        expiresAtMs: explosion.expiresAt,
      })),
    ];
    const hits = findPlayersHitByExplosions(
      [this.localPlayer],
      allExplosions,
      nowMs
    );

    if (hits.length > 0) {
      this.localPlayer.alive = false;
      this.movement = [];
      this.moved = true;
    }
  }

  private syncVisualState(markChanged = true): void {
    const nextBombs = this.world.getBombsForOwner(this.localPlayer.id);
    const nextExplosions = this.world.getExplosionsForOwner(
      this.localPlayer.id
    );
    const signature = JSON.stringify({
      bombs: nextBombs.map((bomb) => [
        bomb.id,
        bomb.position.x,
        bomb.position.y,
        bomb.detonateAt,
      ]),
      explosions: nextExplosions.map((explosion) => [
        explosion.id,
        explosion.expiresAt,
      ]),
    });

    if (signature !== this.visualSignature) {
      this.bombs = nextBombs;
      this.explosions = nextExplosions;
      this.visualSignature = signature;
      this.changed = markChanged;
    }
  }
}
