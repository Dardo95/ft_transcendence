/**
 * Shared game physics: continuous movement, gradual corner sliding, bomb explosions, and power-ups.
 * Used by: backend game engine (`movement`, `explosion`, `power-up` systems) and frontend Rules demo.
 */

import type {
  MovementDirection,
  MovementInput,
  MovementPriorityInput,
  Position,
  PowerUpType,
  TerrainType,
  WorldPosition,
} from "./game.js";
import { overlapsTile, PLAYER_HALF_SIZE } from "./overtime.js";

export interface PhysicsBomb {
  id: string;
  ownerId: string;
  position: Position;
  detonateAtMs: number;
  blastRadius: number;
  passThroughPlayerIds?: ReadonlySet<string>;
}

export interface PhysicsExplosion {
  id: string;
  ownerId: string;
  cells: Position[];
  expiresAtMs: number;
}

export interface PhysicsPlayer {
  id: string;
  position: WorldPosition;
  alive: boolean;
}

export interface PhysicsPowerUp {
  id: string;
  type: PowerUpType;
  position: Position;
}

export interface PowerUpPlayerStats extends PhysicsPlayer {
  bombCapacity: number;
  blastRadius: number;
  /** Caller chooses the unit: tiles/s in backend or integer level in the demo. */
  speed: number;
}

export type TerrainGrid = readonly (readonly TerrainType[])[];

const DIRECTIONS: readonly Position[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

const MOVEMENT_DIRECTIONS: readonly MovementDirection[] = ["up", "down", "left", "right"];

const STOPPED_MOVEMENT: MovementInput = {
  up: false,
  down: false,
  left: false,
  right: false,
};

const COLLISION_EPSILON = 1e-9;
const MAX_SUBSTEP_DISTANCE = 0.05;
const MAX_CORNER_CORRECTION = 0.48;

function tileKey(position: Position): string {
  return `${position.x},${position.y}`;
}

/** Returns null for coordinates outside the board. */
export function terrainAt(tiles: TerrainGrid, x: number, y: number): TerrainType | null {
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    y < 0 ||
    x < 0 ||
    y >= tiles.length ||
    x >= (tiles[y]?.length ?? 0)
  ) {
    return null;
  }

  return tiles[y][x] ?? null;
}

/** Normalizes both priority-array input and legacy single-direction object input. */
export function normalizeMovementPriorities(
  input: MovementPriorityInput | MovementInput,
): MovementPriorityInput | null {
  if (Array.isArray(input)) {
    if (
      input.length > MOVEMENT_DIRECTIONS.length ||
      input.some((direction) => !MOVEMENT_DIRECTIONS.includes(direction as MovementDirection)) ||
      new Set(input).size !== input.length
    ) {
      return null;
    }

    return [...input];
  }

  const directions = MOVEMENT_DIRECTIONS.filter((direction) => input[direction] === true);
  const hasInvalidValue = MOVEMENT_DIRECTIONS.some(
    (direction) => typeof input[direction] !== "boolean",
  );

  if (hasInvalidValue || directions.length > 1) {
    return null;
  }

  return directions;
}

/** Converts a single active direction into a four-way boolean `MovementInput`. */
export function movementInputForDirection(direction?: MovementDirection): MovementInput {
  return {
    up: direction === "up",
    down: direction === "down",
    left: direction === "left",
    right: direction === "right",
  };
}

function directionVector(direction: MovementDirection): Position {
  switch (direction) {
    case "up":
      return { x: 0, y: -1 };
    case "down":
      return { x: 0, y: 1 };
    case "left":
      return { x: -1, y: 0 };
    case "right":
      return { x: 1, y: 0 };
  }
}

/** Checks terrain and bomb collisions; players inside a bomb they just placed can still walk out. */
export function collidesWithPhysicsObstacle(
  position: WorldPosition,
  playerId: string,
  tiles: TerrainGrid,
  bombs: readonly PhysicsBomb[] = [],
): boolean {
  const minTileX = Math.floor(position.x - PLAYER_HALF_SIZE + COLLISION_EPSILON);
  const maxTileX = Math.floor(position.x + PLAYER_HALF_SIZE - COLLISION_EPSILON);
  const minTileY = Math.floor(position.y - PLAYER_HALF_SIZE + COLLISION_EPSILON);
  const maxTileY = Math.floor(position.y + PLAYER_HALF_SIZE - COLLISION_EPSILON);

  for (let tileY = minTileY; tileY <= maxTileY; tileY++) {
    for (let tileX = minTileX; tileX <= maxTileX; tileX++) {
      if (
        overlapsTile(position, { x: tileX, y: tileY }) &&
        terrainAt(tiles, tileX, tileY) !== "FLOOR"
      ) {
        return true;
      }
    }
  }

  return collidesWithPhysicsBomb(position, playerId, bombs);
}

/** Checks collisions against active bombs only, respecting pass-through exemptions. */
export function collidesWithPhysicsBomb(
  position: WorldPosition,
  playerId: string,
  bombs: readonly PhysicsBomb[] = [],
): boolean {
  for (const bomb of bombs) {
    if (bomb.passThroughPlayerIds?.has(playerId)) {
      continue;
    }

    if (overlapsTile(position, bomb.position)) {
      return true;
    }
  }

  return false;
}

function movePlayerStep(
  position: WorldPosition,
  playerId: string,
  direction: Position,
  distance: number,
  tiles: TerrainGrid,
  bombs: readonly PhysicsBomb[],
): { position: WorldPosition; moved: boolean } {
  const next = {
    x: position.x + direction.x * distance,
    y: position.y + direction.y * distance,
  };

  if (!collidesWithPhysicsObstacle(next, playerId, tiles, bombs)) {
    return { position: next, moved: true };
  }

  // When grazing a corner, find the tile center along the perpendicular axis.
  const perpendicularPosition = direction.x !== 0 ? position.y : position.x;
  const perpendicularCenter = Math.floor(perpendicularPosition) + 0.5;
  const distanceToCenter = perpendicularCenter - perpendicularPosition;

  if (distanceToCenter === 0 || Math.abs(distanceToCenter) > MAX_CORNER_CORRECTION) {
    return { position, moved: false };
  }

  // Only slide if the corridor ahead is actually clear once centered.
  const centeredNext =
    direction.x !== 0
      ? { x: next.x, y: perpendicularCenter }
      : { x: perpendicularCenter, y: next.y };

  if (collidesWithPhysicsObstacle(centeredNext, playerId, tiles, bombs)) {
    return { position, moved: false };
  }

  // Slide gradually toward the corridor center without teleporting sideways.
  const slide = Math.sign(distanceToCenter) * Math.min(distance, Math.abs(distanceToCenter));
  const corrected =
    direction.x !== 0
      ? { x: position.x, y: position.y + slide }
      : { x: position.x + slide, y: position.y };

  if (collidesWithPhysicsObstacle(corrected, playerId, tiles, bombs)) {
    return { position, moved: false };
  }

  return { position: corrected, moved: true };
}

export interface MovePlayerOptions {
  playerId: string;
  position: WorldPosition;
  speedTilesPerSecond: number;
  priorities: MovementPriorityInput;
  deltaSeconds: number;
  tiles: TerrainGrid;
  bombs?: readonly PhysicsBomb[];
}

export interface MovePlayerResult {
  position: WorldPosition;
  movementInput: MovementInput;
  moved: boolean;
}

/** Advances a player in 0.05-tile substeps with key priorities and gradual corner sliding. */
export function movePlayerWithCollisions(options: MovePlayerOptions): MovePlayerResult {
  const { playerId, speedTilesPerSecond, priorities, deltaSeconds, tiles, bombs = [] } = options;
  let position = { ...options.position };
  let movementInput = { ...STOPPED_MOVEMENT };
  let moved = false;

  if (
    priorities.length === 0 ||
    speedTilesPerSecond <= 0 ||
    !Number.isFinite(deltaSeconds) ||
    deltaSeconds <= 0
  ) {
    return { position, movementInput, moved };
  }

  const distance = speedTilesPerSecond * deltaSeconds;
  const steps = Math.max(1, Math.ceil(distance / MAX_SUBSTEP_DISTANCE));
  const stepDistance = distance / steps;

  for (let step = 0; step < steps; step++) {
    let movedThisStep = false;

    for (const directionName of priorities) {
      const vector = directionVector(directionName);
      const result = movePlayerStep(position, playerId, vector, stepDistance, tiles, bombs);

      if (!result.moved) {
        continue;
      }

      position = result.position;
      movementInput = movementInputForDirection(directionName);
      moved = true;
      movedThisStep = true;
      break;
    }

    if (!movedThisStep) {
      movementInput = { ...STOPPED_MOVEMENT };
      break;
    }
  }

  return { position, movementInput, moved };
}

/** Returns true once a player has walked completely clear of a bomb they were allowed to pass through. */
export function shouldReleaseBombPassThrough(
  playerId: string,
  position: WorldPosition,
  bomb: PhysicsBomb,
): boolean {
  return (
    bomb.passThroughPlayerIds?.has(playerId) === true && !overlapsTile(position, bomb.position)
  );
}

export interface BombExplosionCalculation {
  cells: Position[];
  destroyedWalls: Position[];
  chainedBombIds: string[];
}

/** Computes a single cross-shaped blast without mutating the board. */
export function calculateBombExplosion(
  tiles: TerrainGrid,
  bomb: Pick<PhysicsBomb, "id" | "position" | "blastRadius">,
  bombs: readonly PhysicsBomb[] = [],
): BombExplosionCalculation {
  const cells = new Map<string, Position>();
  const destroyedWalls = new Map<string, Position>();
  const chainedBombIds = new Set<string>();
  const addCell = (x: number, y: number): void => {
    const position = { x, y };
    cells.set(tileKey(position), position);
  };

  addCell(bomb.position.x, bomb.position.y);

  for (const direction of DIRECTIONS) {
    for (let distance = 1; distance <= bomb.blastRadius; distance++) {
      const x = bomb.position.x + direction.x * distance;
      const y = bomb.position.y + direction.y * distance;
      const terrain = terrainAt(tiles, x, y);

      if (terrain === null || terrain === "WALL" || terrain === "INDESTRUCTIBLE") {
        break;
      }

      addCell(x, y);

      if (terrain === "DESTRUCTIBLE") {
        const position = { x, y };
        destroyedWalls.set(tileKey(position), position);
        break;
      }

      const chainedBomb = bombs.find(
        (candidate) =>
          candidate.id !== bomb.id && candidate.position.x === x && candidate.position.y === y,
      );

      if (chainedBomb) {
        chainedBombIds.add(chainedBomb.id);
      }
    }
  }

  return {
    cells: [...cells.values()],
    destroyedWalls: [...destroyedWalls.values()],
    chainedBombIds: [...chainedBombIds],
  };
}

export interface ResolveBombExplosionsOptions {
  tiles: TerrainGrid;
  bombs: readonly PhysicsBomb[];
  nowMs: number;
  explosionDurationMs: number;
}

export interface ResolveBombExplosionsResult {
  detonatedBombIds: string[];
  explosions: PhysicsExplosion[];
  destroyedWalls: Position[];
}

/**
 * Deterministically resolves expired bombs and chain reactions without mutating the board
 * so callers can apply destroyed walls after all rays are computed.
 */
export function resolveBombExplosions(
  options: ResolveBombExplosionsOptions,
): ResolveBombExplosionsResult {
  const { tiles, bombs, nowMs, explosionDurationMs } = options;
  if (!Number.isFinite(nowMs)) {
    throw new RangeError("nowMs must be finite");
  }

  const pendingBombIds = bombs
    .filter((bomb) => bomb.detonateAtMs <= nowMs)
    .sort((a, b) => a.detonateAtMs - b.detonateAtMs || a.id.localeCompare(b.id))
    .map((bomb) => bomb.id);
  const queuedBombIds = new Set(pendingBombIds);
  const detonatedBombIds: string[] = [];
  const destroyedWalls = new Map<string, Position>();
  const explosions: PhysicsExplosion[] = [];

  for (let index = 0; index < pendingBombIds.length; index++) {
    const bombId = pendingBombIds[index];
    const bomb = bombs.find((candidate) => candidate.id === bombId);

    if (!bomb) {
      continue;
    }

    detonatedBombIds.push(bomb.id);
    const calculation = calculateBombExplosion(tiles, bomb, bombs);

    for (const wall of calculation.destroyedWalls) {
      destroyedWalls.set(tileKey(wall), wall);
    }

    for (const chainedBombId of calculation.chainedBombIds) {
      if (queuedBombIds.has(chainedBombId)) {
        continue;
      }

      queuedBombIds.add(chainedBombId);
      pendingBombIds.push(chainedBombId);
    }

    explosions.push({
      id: `${bomb.id}:explosion:${nowMs}:${explosions.length}`,
      ownerId: bomb.ownerId,
      cells: calculation.cells,
      expiresAtMs: nowMs + explosionDurationMs,
    });
  }

  return {
    detonatedBombIds,
    explosions,
    destroyedWalls: [...destroyedWalls.values()],
  };
}

/** Filters explosions that are still active at `nowMs`. */
export function activePhysicsExplosions(
  explosions: readonly PhysicsExplosion[],
  nowMs: number,
): PhysicsExplosion[] {
  return explosions.filter((explosion) => explosion.expiresAtMs > nowMs);
}

export interface ExplosionHit {
  playerId: string;
  killerId: string | null;
}

/** Returns at most one hit per player, attributing the kill to a rival flame when present. */
export function findPlayersHitByExplosions(
  players: readonly PhysicsPlayer[],
  explosions: readonly PhysicsExplosion[],
  nowMs: number,
): ExplosionHit[] {
  const active = activePhysicsExplosions(explosions, nowMs);
  const hits: ExplosionHit[] = [];

  for (const player of players) {
    if (!player.alive) {
      continue;
    }

    const playerExplosions = active.filter((explosion) =>
      explosion.cells.some((cell) => overlapsTile(player.position, cell)),
    );

    if (playerExplosions.length === 0) {
      continue;
    }

    hits.push({
      playerId: player.id,
      killerId:
        playerExplosions.find((explosion) => explosion.ownerId !== player.id)?.ownerId ?? null,
    });
  }

  return hits;
}

export interface SpawnPowerUpsOptions {
  dropChance: number;
  random: () => number;
  createId: () => string;
  occupiedBombs?: readonly Position[];
}

function readRandom(random: () => number): number {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("Random source must return a value in [0, 1)");
  }
  return value;
}

/** Computes power-up drops for destroyed walls with injected RNG and ID factory. */
export function spawnPowerUpsFromDestroyedWalls(
  tiles: TerrainGrid,
  destroyedWalls: readonly Position[],
  existingPowerUps: readonly PhysicsPowerUp[],
  options: SpawnPowerUpsOptions,
): PhysicsPowerUp[] {
  const spawned: PhysicsPowerUp[] = [];
  const visitedTiles = new Set<string>();
  const occupiedPowerUps = new Set(existingPowerUps.map((powerUp) => tileKey(powerUp.position)));
  const occupiedBombs = new Set((options.occupiedBombs ?? []).map(tileKey));
  const generatedIds = new Set(existingPowerUps.map((powerUp) => powerUp.id));
  const powerUpTypes: readonly PowerUpType[] = ["EXTRA_BOMB", "BLAST_RADIUS", "SPEED"];

  for (const wall of destroyedWalls) {
    const key = tileKey(wall);
    if (visitedTiles.has(key)) {
      continue;
    }
    visitedTiles.add(key);

    if (
      terrainAt(tiles, wall.x, wall.y) !== "FLOOR" ||
      occupiedBombs.has(key) ||
      occupiedPowerUps.has(key)
    ) {
      continue;
    }

    if (readRandom(options.random) >= options.dropChance) {
      continue;
    }

    const typeIndex = Math.floor(readRandom(options.random) * powerUpTypes.length);
    const id = options.createId();
    if (!id.trim() || generatedIds.has(id)) {
      throw new Error(`Invalid or duplicate power-up ID: ${id}`);
    }

    const powerUp: PhysicsPowerUp = {
      id,
      type: powerUpTypes[typeIndex],
      position: { ...wall },
    };

    generatedIds.add(id);
    occupiedPowerUps.add(key);
    spawned.push(powerUp);
  }

  return spawned;
}

export interface CollectPowerUpsOptions {
  players: readonly PowerUpPlayerStats[];
  powerUps: readonly PhysicsPowerUp[];
  explosions: readonly PhysicsExplosion[];
  nowMs: number;
  maxBombCapacity: number;
  maxBlastRadius: number;
  maxSpeed: number;
  speedIncrement: number;
}

export interface CollectPowerUpsResult {
  players: PowerUpPlayerStats[];
  remainingPowerUpIds: string[];
  collected: { powerUpId: string; playerId: string; type: PowerUpType }[];
}

/** Applies power-up pickups for alive players not standing in active flames. */
export function collectPowerUps(options: CollectPowerUpsOptions): CollectPowerUpsResult {
  const updatedPlayers = options.players.map((player) => ({ ...player }));
  const playerById = new Map(updatedPlayers.map((player) => [player.id, player]));
  const remainingPowerUps = new Set(options.powerUps.map((powerUp) => powerUp.id));
  const collected: CollectPowerUpsResult["collected"] = [];
  const activeExplosions = activePhysicsExplosions(options.explosions, options.nowMs);

  for (const originalPlayer of options.players) {
    const player = playerById.get(originalPlayer.id);
    if (!player?.alive) {
      continue;
    }

    const insideFlame = activeExplosions.some((explosion) =>
      explosion.cells.some((cell) => overlapsTile(player.position, cell)),
    );
    if (insideFlame) {
      continue;
    }

    for (const powerUp of options.powerUps) {
      if (!remainingPowerUps.has(powerUp.id)) {
        continue;
      }
      if (!overlapsTile(player.position, powerUp.position)) {
        continue;
      }

      switch (powerUp.type) {
        case "EXTRA_BOMB":
          player.bombCapacity = Math.min(options.maxBombCapacity, player.bombCapacity + 1);
          break;
        case "BLAST_RADIUS":
          player.blastRadius = Math.min(options.maxBlastRadius, player.blastRadius + 1);
          break;
        case "SPEED":
          player.speed = Math.min(options.maxSpeed, player.speed + options.speedIncrement);
          break;
      }

      remainingPowerUps.delete(powerUp.id);
      collected.push({
        powerUpId: powerUp.id,
        playerId: player.id,
        type: powerUp.type,
      });
    }
  }

  return {
    players: updatedPlayers,
    remainingPowerUpIds: options.powerUps
      .filter((powerUp) => remainingPowerUps.has(powerUp.id))
      .map((powerUp) => powerUp.id),
    collected,
  };
}
