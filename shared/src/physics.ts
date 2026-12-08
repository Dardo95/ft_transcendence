import type {
  MovementDirection,
  MovementInput,
  MovementPriorityInput,
  Position,
  PowerUpType,
  TerrainType,
  WorldPosition,
} from './game.js';
import { overlapsTile, PLAYER_HALF_SIZE } from './overtime.js';

/**
 * Tipos mínimos del estado físico. No dependen de NestJS, PixiJS, Node ni
 * del modelo de sesión concreto de cada consumidor.
 */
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
  /** El consumidor elige la unidad: tiles/s en backend o nivel en la demo. */
  speed: number;
}

export type TerrainGrid = readonly (readonly TerrainType[])[];

const DIRECTIONS: readonly Position[] = [
  { x: 0, y: -1 }, // Arriba
  { x: 0, y: 1 }, // Abajo
  { x: -1, y: 0 }, // Izquierda
  { x: 1, y: 0 }, // Derecha
];

const MOVEMENT_DIRECTIONS: readonly MovementDirection[] = [
  'up',
  'down',
  'left',
  'right',
];

const STOPPED_MOVEMENT: MovementInput = {
  up: false,
  down: false,
  left: false,
  right: false,
};

const COLLISION_EPSILON = 1e-9;
const MAX_SUBSTEP_DISTANCE = 0.05;
const WORLD_PIXELS_PER_TILE = 64;
const CORNER_CORRECTION_STEP = 1 / WORLD_PIXELS_PER_TILE;
const MAX_CORNER_CORRECTION = 4 / WORLD_PIXELS_PER_TILE;

function tileKey(position: Position): string {
  return `${position.x},${position.y}`;
}

/** Devuelve null para coordenadas fuera del tablero. */
export function terrainAt(
  tiles: TerrainGrid,
  x: number,
  y: number
): TerrainType | null {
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

/**
 * Normaliza el formato actual y el anterior de entrada. Una lista conserva
 * el orden de prioridad; el objeto legacy solo admite una dirección.
 */
export function normalizeMovementPriorities(
  input: MovementPriorityInput | MovementInput
): MovementPriorityInput | null {
  if (Array.isArray(input)) {
    if (
      input.length > MOVEMENT_DIRECTIONS.length ||
      input.some(
        (direction) =>
          !MOVEMENT_DIRECTIONS.includes(direction as MovementDirection)
      ) ||
      new Set(input).size !== input.length
    ) {
      return null;
    }

    return [...input];
  }

  const directions = MOVEMENT_DIRECTIONS.filter(
    (direction) => input[direction] === true
  );
  const hasInvalidValue = MOVEMENT_DIRECTIONS.some(
    (direction) => typeof input[direction] !== 'boolean'
  );

  if (hasInvalidValue || directions.length > 1) {
    return null;
  }

  return directions;
}

export function movementInputForDirection(
  direction?: MovementDirection
): MovementInput {
  return {
    up: direction === 'up',
    down: direction === 'down',
    left: direction === 'left',
    right: direction === 'right',
  };
}

function directionVector(direction: MovementDirection): Position {
  switch (direction) {
    case 'up':
      return { x: 0, y: -1 };
    case 'down':
      return { x: 0, y: 1 };
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
  }
}

/**
 * Colisión autoritativa con terreno y bombas. Los jugadores que ya estaban
 * dentro de una bomba al colocarla pueden salir, pero no volver a entrar.
 */
export function collidesWithPhysicsObstacle(
  position: WorldPosition,
  playerId: string,
  tiles: TerrainGrid,
  bombs: readonly PhysicsBomb[] = []
): boolean {
  const minTileX = Math.floor(
    position.x - PLAYER_HALF_SIZE + COLLISION_EPSILON
  );
  const maxTileX = Math.floor(
    position.x + PLAYER_HALF_SIZE - COLLISION_EPSILON
  );
  const minTileY = Math.floor(
    position.y - PLAYER_HALF_SIZE + COLLISION_EPSILON
  );
  const maxTileY = Math.floor(
    position.y + PLAYER_HALF_SIZE - COLLISION_EPSILON
  );

  for (let tileY = minTileY; tileY <= maxTileY; tileY++) {
    for (let tileX = minTileX; tileX <= maxTileX; tileX++) {
      if (
        overlapsTile(position, { x: tileX, y: tileY }) &&
        terrainAt(tiles, tileX, tileY) !== 'FLOOR'
      ) {
        return true;
      }
    }
  }

  return collidesWithPhysicsBomb(position, playerId, bombs);
}

/** Comprueba exclusivamente las bombas (útil para consultas de compatibilidad). */
export function collidesWithPhysicsBomb(
  position: WorldPosition,
  playerId: string,
  bombs: readonly PhysicsBomb[] = []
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
  bombs: readonly PhysicsBomb[]
): { position: WorldPosition; moved: boolean } {
  const next = {
    x: position.x + direction.x * distance,
    y: position.y + direction.y * distance,
  };

  if (!collidesWithPhysicsObstacle(next, playerId, tiles, bombs)) {
    return { position: next, moved: true };
  }

  // Al rozar una esquina, solo se permite corregir el eje perpendicular.
  const perpendicularPosition =
    direction.x !== 0 ? position.y : position.x;
  const perpendicularCenter = Math.floor(perpendicularPosition) + 0.5;
  const correctionDirection = Math.sign(
    perpendicularCenter - perpendicularPosition
  );

  if (correctionDirection === 0) {
    return { position, moved: false };
  }

  const correctionSteps = Math.floor(
    MAX_CORNER_CORRECTION / CORNER_CORRECTION_STEP
  );

  for (let step = 1; step <= correctionSteps; step++) {
    const correction =
      correctionDirection * step * CORNER_CORRECTION_STEP;
    const corrected =
      direction.x !== 0
        ? { x: position.x, y: position.y + correction }
        : { x: position.x + correction, y: position.y };
    const correctedNext = {
      x: corrected.x + direction.x * distance,
      y: corrected.y + direction.y * distance,
    };

    if (
      collidesWithPhysicsObstacle(corrected, playerId, tiles, bombs) ||
      collidesWithPhysicsObstacle(correctedNext, playerId, tiles, bombs)
    ) {
      continue;
    }

    return { position: correctedNext, moved: true };
  }

  return { position, moved: false };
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

/**
 * Movimiento continuo compartido por servidor y demo. Usa subpasos de 0,05
 * casillas, prioridades de teclas y la corrección de esquinas del backend.
 */
export function movePlayerWithCollisions(
  options: MovePlayerOptions
): MovePlayerResult {
  const {
    playerId,
    speedTilesPerSecond,
    priorities,
    deltaSeconds,
    tiles,
    bombs = [],
  } = options;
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
      const result = movePlayerStep(
        position,
        playerId,
        vector,
        stepDistance,
        tiles,
        bombs
      );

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

export function shouldReleaseBombPassThrough(
  playerId: string,
  position: WorldPosition,
  bomb: PhysicsBomb
): boolean {
  return (
    bomb.passThroughPlayerIds?.has(playerId) === true &&
    !overlapsTile(position, bomb.position)
  );
}

export interface BombExplosionCalculation {
  cells: Position[];
  destroyedWalls: Position[];
  chainedBombIds: string[];
}

/** Calcula un único rayo en cruz sin modificar el tablero. */
export function calculateBombExplosion(
  tiles: TerrainGrid,
  bomb: Pick<PhysicsBomb, 'id' | 'position' | 'blastRadius'>,
  bombs: readonly PhysicsBomb[] = []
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

      if (
        terrain === null ||
        terrain === 'WALL' ||
        terrain === 'INDESTRUCTIBLE'
      ) {
        break;
      }

      addCell(x, y);

      if (terrain === 'DESTRUCTIBLE') {
        const position = { x, y };
        destroyedWalls.set(tileKey(position), position);
        break;
      }

      const chainedBomb = bombs.find(
        (candidate) =>
          candidate.id !== bomb.id &&
          candidate.position.x === x &&
          candidate.position.y === y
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
 * Resuelve las detonaciones vencidas y toda su cadena de forma determinista.
 * El tablero no se muta: los muros se devuelven para que cada consumidor
 * actualice su propio estado después de calcular todos los rayos.
 */
export function resolveBombExplosions(
  options: ResolveBombExplosionsOptions
): ResolveBombExplosionsResult {
  const { tiles, bombs, nowMs, explosionDurationMs } = options;
  if (!Number.isFinite(nowMs)) {
    throw new RangeError('nowMs must be finite');
  }

  const pendingBombIds = bombs
    .filter((bomb) => bomb.detonateAtMs <= nowMs)
    .sort(
      (a, b) =>
        a.detonateAtMs - b.detonateAtMs || a.id.localeCompare(b.id)
    )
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

export function activePhysicsExplosions(
  explosions: readonly PhysicsExplosion[],
  nowMs: number
): PhysicsExplosion[] {
  return explosions.filter((explosion) => explosion.expiresAtMs > nowMs);
}

export interface ExplosionHit {
  playerId: string;
  killerId: string | null;
}

/** Devuelve una sola baja por jugador y el propietario de una llama rival. */
export function findPlayersHitByExplosions(
  players: readonly PhysicsPlayer[],
  explosions: readonly PhysicsExplosion[],
  nowMs: number
): ExplosionHit[] {
  const active = activePhysicsExplosions(explosions, nowMs);
  const hits: ExplosionHit[] = [];

  for (const player of players) {
    if (!player.alive) {
      continue;
    }

    const playerExplosions = active.filter((explosion) =>
      explosion.cells.some((cell) => overlapsTile(player.position, cell))
    );

    if (playerExplosions.length === 0) {
      continue;
    }

    hits.push({
      playerId: player.id,
      killerId:
        playerExplosions.find((explosion) => explosion.ownerId !== player.id)
          ?.ownerId ?? null,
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
    throw new RangeError('Random source must return a value in [0, 1)');
  }
  return value;
}

/**
 * Calcula los drops de los muros destruidos. La fuente aleatoria y la creación
 * de IDs se inyectan para mantener el módulo independiente de Node/browser.
 */
export function spawnPowerUpsFromDestroyedWalls(
  tiles: TerrainGrid,
  destroyedWalls: readonly Position[],
  existingPowerUps: readonly PhysicsPowerUp[],
  options: SpawnPowerUpsOptions
): PhysicsPowerUp[] {
  const spawned: PhysicsPowerUp[] = [];
  const visitedTiles = new Set<string>();
  const occupiedPowerUps = new Set(
    existingPowerUps.map((powerUp) => tileKey(powerUp.position))
  );
  const occupiedBombs = new Set(
    (options.occupiedBombs ?? []).map(tileKey)
  );
  const generatedIds = new Set(existingPowerUps.map((powerUp) => powerUp.id));
  const powerUpTypes: readonly PowerUpType[] = [
    'EXTRA_BOMB',
    'BLAST_RADIUS',
    'SPEED',
  ];

  for (const wall of destroyedWalls) {
    const key = tileKey(wall);
    if (visitedTiles.has(key)) {
      continue;
    }
    visitedTiles.add(key);

    if (
      terrainAt(tiles, wall.x, wall.y) !== 'FLOOR' ||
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

/**
 * Recogida compartida de mejoras. La conversión/unidad de velocidad queda
 * parametrizada para usar exactamente la misma regla con el modelo del juego
 * (tiles/s) y con el contador de niveles de la demo.
 */
export function collectPowerUps(
  options: CollectPowerUpsOptions
): CollectPowerUpsResult {
  const updatedPlayers = options.players.map((player) => ({ ...player }));
  const playerById = new Map(updatedPlayers.map((player) => [player.id, player]));
  const remainingPowerUps = new Set(options.powerUps.map((powerUp) => powerUp.id));
  const collected: CollectPowerUpsResult['collected'] = [];
  const activeExplosions = activePhysicsExplosions(
    options.explosions,
    options.nowMs
  );

  for (const originalPlayer of options.players) {
    const player = playerById.get(originalPlayer.id);
    if (!player?.alive) {
      continue;
    }

    const insideFlame = activeExplosions.some((explosion) =>
      explosion.cells.some((cell) => overlapsTile(player.position, cell))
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
        case 'EXTRA_BOMB':
          player.bombCapacity = Math.min(
            options.maxBombCapacity,
            player.bombCapacity + 1
          );
          break;
        case 'BLAST_RADIUS':
          player.blastRadius = Math.min(
            options.maxBlastRadius,
            player.blastRadius + 1
          );
          break;
        case 'SPEED':
          player.speed = Math.min(
            options.maxSpeed,
            player.speed + options.speedIncrement
          );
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
