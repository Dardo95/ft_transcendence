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

// Tope de delta para que una pestaña suspendida no atraviese muros: un tick
// de `tickRateHz` (50 ms a 20 Hz), igual que el paso fijo del backend.
const MAX_STEP_MS = 1000 / GAME_DEFAULTS.tickRateHz;
const STOPPED: MovementPriorityInput = [];

/**
 * Controla un jugador local de la demo. El movimiento, las colisiones y la
 * resolución de explosiones se delegan a @transcendence/shared a través del
 * mundo común, también compartido por los pilotos de los bots.
 */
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

  /** Mantiene el reloj interno alineado durante fases pausadas (p. ej. countdown). */
  syncTime(nowMs: number): void {
    this.lastNowMs = nowMs;
  }

  /**
   * Coloca una bomba en la casilla actual. Devuelve false si la rechaza por
   * muerte, terreno, ocupación o capacidad agotada.
   */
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

  /** true si cambió la lista de bombas/explosiones de este piloto. */
  consumeChanged(): boolean {
    const changed = this.changed;
    this.changed = false;
    return changed;
  }

  /** Fase de movimiento; el llamador puede mover a todos antes de detonar. */
  move(deltaMs: number): void {
    if (this.localPlayer.alive) {
      this.moveLocalPlayer(Math.min(deltaMs, MAX_STEP_MS));
    }

    this.world.releasePassThrough(
      this.localPlayer.id,
      this.localPlayer.position
    );
  }

  /** Fase de efectos: detonaciones globales, sincronización visual y daño. */
  resolve(
    nowMs: number,
    externalExplosions: readonly ExplosionSnapshot[] = []
  ): void {
    this.lastNowMs = nowMs;
    // DemoWorld lo procesa una sola vez por timestamp: las bombas de todos
    // los pilotos participan en las mismas cadenas.
    this.world.updateBombsAndExplosions(nowMs);
    this.syncVisualState();
    this.checkDeath(nowMs, externalExplosions);
  }

  /** API cómoda para tests y usos aislados: mueve y resuelve en un paso. */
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
      speedTilesPerSecond: speedLevelToTilesPerSecond(
        this.localPlayer.speed
      ),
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
