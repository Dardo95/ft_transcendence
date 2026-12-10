import type {
  BombSnapshot,
  ExplosionSnapshot,
  GamePlayerSnapshot,
  Position,
  PowerUpSnapshot,
  TerrainType,
} from '@transcendence/shared';
import {
  activePhysicsExplosions,
  calculateBombExplosion,
  collectPowerUps as collectSharedPowerUps,
  collidesWithPhysicsBomb,
  GAME_DEFAULTS,
  MAX_SPEED_LEVEL,
  overlapsTile,
  resolveBombExplosions,
  shouldReleaseBombPassThrough,
  spawnPowerUpsFromDestroyedWalls,
  type PhysicsBomb,
  type PhysicsExplosion,
} from '@transcendence/shared';

import { TileType } from '../map/types';

const TILE_TO_TERRAIN: Record<number, TerrainType | null> = {
  [TileType.EMPTY]: null,
  [TileType.FLOOR]: 'FLOOR',
  [TileType.WALL]: 'WALL',
  [TileType.DESTRUCTIBLE]: 'DESTRUCTIBLE',
  [TileType.INDESTRUCTIBLE]: 'INDESTRUCTIBLE',
};

export interface DemoWorldOptions {
  /** RNG inyectado: en producción `Math.random`, en tests una secuencia. */
  random?: () => number;
}

interface DemoBomb extends PhysicsBomb {
  passThroughPlayerIds: Set<string>;
}

/**
 * Mundo compartido de los pilotos de la demo. Conserva los números que
 * necesita PixiJS, pero mantiene en paralelo el terreno tipado que consume
 * exactamente la misma física que el backend.
 */
export class DemoWorld {
  /** Copia privada: `demoMap` nunca se muta. */
  readonly map: number[][];
  private readonly terrain: TerrainType[][];
  private powerUps: PowerUpSnapshot[] = [];
  private readonly bombs = new Map<string, DemoBomb>();
  private explosions: PhysicsExplosion[] = [];
  private mapChanged = false;
  private powerUpsChanged = false;
  private lastBombUpdateMs = Number.NEGATIVE_INFINITY;
  private nextPowerUpId = 0;
  private readonly random: () => number;

  constructor(sourceMap: number[][], options: DemoWorldOptions = {}) {
    this.map = sourceMap.map((row) => [...row]);
    this.terrain = sourceMap.map((row) =>
      row.map((tile) => TILE_TO_TERRAIN[tile] ?? 'WALL')
    );
    this.random = options.random ?? Math.random;
  }

  getPowerUps(): readonly PowerUpSnapshot[] {
    return this.powerUps;
  }

  getTerrain(): readonly (readonly TerrainType[])[] {
    return this.terrain;
  }

  getActiveExplosions(): readonly PhysicsExplosion[] {
    return this.explosions;
  }

  getBombsForOwner(ownerId: string): BombSnapshot[] {
    return [...this.bombs.values()]
      .filter((bomb) => bomb.ownerId === ownerId)
      .map((bomb) => ({
        id: bomb.id,
        ownerId: bomb.ownerId,
        position: { ...bomb.position },
        detonateAt: bomb.detonateAtMs,
        blastRadius: bomb.blastRadius,
      }));
  }

  getExplosionsForOwner(ownerId: string): ExplosionSnapshot[] {
    return this.explosions
      .filter((explosion) => explosion.ownerId === ownerId)
      .map((explosion) => ({
        id: explosion.id,
        cells: explosion.cells.map((cell) => ({ ...cell })),
        expiresAt: explosion.expiresAtMs,
      }));
  }

  /**
   * Registra una bomba global de la demo. Los jugadores cuya hitbox ya pisa
   * la bomba pueden salir, pero no volver a entrar.
   */
  registerBomb(
    bomb: Pick<BombSnapshot, 'id' | 'position'> &
      Partial<Omit<BombSnapshot, 'id' | 'position'>>,
    players: readonly GamePlayerSnapshot[]
  ): void {
    const passThroughPlayerIds = new Set<string>();

    for (const player of players) {
      if (player.alive && overlapsTile(player.position, bomb.position)) {
        passThroughPlayerIds.add(player.id);
      }
    }

    this.bombs.set(bomb.id, {
      id: bomb.id,
      ownerId: bomb.ownerId ?? 'demo',
      position: { ...bomb.position },
      // Los registros antiguos usados solo para probar colisión no detonan.
      detonateAtMs: bomb.detonateAt ?? Number.POSITIVE_INFINITY,
      blastRadius: bomb.blastRadius ?? 1,
      passThroughPlayerIds,
    });
  }

  /** La bomba ya no existe (se usa también al eliminarla por otros efectos). */
  forgetBomb(bombId: string): void {
    this.bombs.delete(bombId);
  }

  isBombAt(position: Position): boolean {
    return [...this.bombs.values()].some(
      (bomb) => bomb.position.x === position.x && bomb.position.y === position.y
    );
  }

  /** Bombas en formato mínimo para el algoritmo compartido de movimiento. */
  getCollisionBombs(): PhysicsBomb[] {
    return [...this.bombs.values()];
  }

  blocksPlayer(playerId: string, x: number, y: number): boolean {
    return collidesWithPhysicsBomb(
      { x, y },
      playerId,
      this.getCollisionBombs()
    );
  }

  releasePassThrough(playerId: string, position: Position): void {
    for (const bomb of this.bombs.values()) {
      if (shouldReleaseBombPassThrough(playerId, position, bomb)) {
        bomb.passThroughPlayerIds?.delete(playerId);
      }
    }
  }

  /**
   * Resuelve una sola explosión inmediata. Se mantiene como utilidad de
   * pruebas; los pilotos reales usan updateBombsAndExplosions para resolver
   * también las cadenas entre bombas de distintos jugadores.
   */
  detonate(bomb: { position: Position; blastRadius: number }): Position[] {
    const calculation = calculateBombExplosion(
      this.terrain,
      { id: '__demo-immediate__', ...bomb },
      [...this.bombs.values()]
    );
    this.applyDestroyedWalls(calculation.destroyedWalls);
    this.spawnPowerUps(calculation.destroyedWalls);
    return calculation.cells;
  }

  /**
   * Actualiza una sola vez por tick todas las bombas del mundo, incluidas las
   * de otros pilotos. Las cadenas y sus celdas se calculan en shared.
   */
  updateBombsAndExplosions(nowMs: number): void {
    if (!Number.isFinite(nowMs)) {
      throw new RangeError('nowMs must be finite');
    }
    if (nowMs === this.lastBombUpdateMs) {
      return;
    }
    this.lastBombUpdateMs = nowMs;

    this.explosions = activePhysicsExplosions(this.explosions, nowMs);

    const resolution = resolveBombExplosions({
      tiles: this.terrain,
      bombs: [...this.bombs.values()],
      nowMs,
      explosionDurationMs: GAME_DEFAULTS.explosionDurationMs,
    });

    for (const bombId of resolution.detonatedBombIds) {
      this.bombs.delete(bombId);
    }

    this.applyDestroyedWalls(resolution.destroyedWalls);
    this.spawnPowerUps(resolution.destroyedWalls);
    this.explosions.push(...resolution.explosions);
  }

  /**
   * Recoge mejoras con la función compartida. En la demo `speed` representa
   * nivel entero; el backend usa tiles/s y configura su propio incremento.
   */
  collect(
    players: readonly GamePlayerSnapshot[],
    explosions: readonly ExplosionSnapshot[],
    nowMs: number
  ): void {
    if (this.powerUps.length === 0) {
      return;
    }

    const activeExplosions: PhysicsExplosion[] = [
      ...this.explosions,
      ...explosions.map((explosion) => ({
        id: explosion.id,
        ownerId: 'environment',
        cells: explosion.cells,
        expiresAtMs: explosion.expiresAt,
      })),
    ];

    const result = collectSharedPowerUps({
      players: players.map((player) => ({
        id: player.id,
        position: player.position,
        alive: player.alive,
        bombCapacity: player.bombCapacity,
        blastRadius: player.blastRadius,
        speed: player.speed,
      })),
      powerUps: this.powerUps,
      explosions: activeExplosions,
      nowMs,
      maxBombCapacity: GAME_DEFAULTS.maxBombCapacity,
      maxBlastRadius: GAME_DEFAULTS.maxBlastRadius,
      maxSpeed: MAX_SPEED_LEVEL,
      speedIncrement: 1,
    });

    for (const updatedPlayer of result.players) {
      const player = players.find(
        (candidate) => candidate.id === updatedPlayer.id
      );
      if (!player) {
        continue;
      }
      player.bombCapacity = updatedPlayer.bombCapacity;
      player.blastRadius = updatedPlayer.blastRadius;
      player.speed = updatedPlayer.speed;
    }

    const remaining = new Set(result.remainingPowerUpIds);
    const nextPowerUps = this.powerUps.filter((powerUp) =>
      remaining.has(powerUp.id)
    );
    if (nextPowerUps.length !== this.powerUps.length) {
      this.powerUps = nextPowerUps;
      this.powerUpsChanged = true;
    }
  }

  /**
   * Cierra una casilla con un muro. Conserva la política previa de la demo:
   * solo transforma piso/caja; el sistema de overtime puede ampliarla aparte.
   */
  closeWall(
    x: number,
    y: number,
    players: readonly GamePlayerSnapshot[]
  ): string[] {
    const tile = this.map[y]?.[x];
    if (tile === undefined) {
      return [];
    }

    if (tile !== TileType.WALL) {
      this.map[y][x] = TileType.WALL;
      this.terrain[y][x] = 'WALL';
      this.mapChanged = true;
    }

    this.powerUps = this.powerUps.filter((powerUp) => {
      const sameTile = powerUp.position.x === x && powerUp.position.y === y;
      if (sameTile) {
        this.powerUpsChanged = true;
      }
      return !sameTile;
    });

    for (const [bombId, bomb] of this.bombs) {
      if (bomb.position.x === x && bomb.position.y === y) {
        this.bombs.delete(bombId);
      }
    }

    const killedPlayerIds: string[] = [];
    for (const player of players) {
      if (player.alive && overlapsTile(player.position, { x, y })) {
        player.alive = false;
        killedPlayerIds.push(player.id);
      }
    }

    return killedPlayerIds;
  }

  consumeMapChanged(): boolean {
    const changed = this.mapChanged;
    this.mapChanged = false;
    return changed;
  }

  consumePowerUpsChanged(): boolean {
    const changed = this.powerUpsChanged;
    this.powerUpsChanged = false;
    return changed;
  }

  private applyDestroyedWalls(destroyedWalls: readonly Position[]): void {
    for (const wall of destroyedWalls) {
      if (this.terrain[wall.y]?.[wall.x] !== 'DESTRUCTIBLE') {
        continue;
      }
      this.terrain[wall.y][wall.x] = 'FLOOR';
      this.map[wall.y][wall.x] = TileType.FLOOR;
      this.mapChanged = true;
    }
  }

  private spawnPowerUps(destroyedWalls: readonly Position[]): void {
    if (destroyedWalls.length === 0) {
      return;
    }

    const spawned = spawnPowerUpsFromDestroyedWalls(
      this.terrain,
      destroyedWalls,
      this.powerUps,
      {
        dropChance: GAME_DEFAULTS.powerUpDropChance,
        random: this.random,
        createId: () => `demo-power-up-${this.nextPowerUpId++}`,
        occupiedBombs: [...this.bombs.values()].map((bomb) => bomb.position),
      }
    );

    if (spawned.length > 0) {
      this.powerUps.push(...spawned);
      this.powerUpsChanged = true;
    }
  }
}
