import type { MovementInput, Position, TerrainType } from "./game.js";
import { PLAYER_HALF_SIZE } from "./overtime.js";

export const STOPPED_MOVEMENT: MovementInput = {
  up: false,
  down: false,
  left: false,
  right: false,
};

const DIRS = [
  { dx: 0, dy: -1, movement: { up: true, down: false, left: false, right: false } },
  { dx: 0, dy: 1, movement: { up: false, down: true, left: false, right: false } },
  { dx: -1, dy: 0, movement: { up: false, down: false, left: true, right: false } },
  { dx: 1, dy: 0, movement: { up: false, down: false, left: false, right: true } },
] as const;

/** Parámetros de ritmo del bot — todo junto para ajustar rápido. */
export const BOT_AI_TUNING = {
  idleChance: 0.4, // Probabilidad de pausa al caminar sin peligro (0..1).
  idleMinMs: 900, // Duración mínima de pausa (ms).
  idleJitterMs: 900, // Extra aleatorio de pausa (ms → 900..1800 ms).
  walkMinMs: 500, // Duración mínima de un paseo (ms).
  walkJitterMs: 900, // Extra aleatorio de paseo (ms → 500..1400 ms).
  bombCooldownMs: 4000, // Espera entre bombas por defecto (demo).
  practiceBombCooldownMs: 4500, // Espera entre bombas en Práctica.
  practiceInitialDelayMs: 1500, // Espera inicial antes de la 1.ª bomba en Práctica.
} as const;

const CENTER_TOLERANCE = 0.18;
const HITBOX_MARGIN = PLAYER_HALF_SIZE + 0.04;

export interface BotBombThreat {
  position: Position;
  blastRadius: number;
}
export interface BotExplosionThreat {
  cells: readonly Position[];
}
export interface BotBrainState {
  direction: MovementInput;
  directionUntilMs: number;
  nextBombAtMs: number;
}
export interface BotDecision {
  movement: MovementInput;
  placeBomb: boolean;
}
export interface BotBrainResult {
  state: BotBrainState;
  decision: BotDecision;
}

export interface BotBrainInputs {
  nowMs: number;
  tiles: readonly (readonly TerrainType[])[];
  position: { x: number; y: number };
  alive: boolean;
  blocked: boolean;
  bombs?: readonly BotBombThreat[];
  explosions?: readonly BotExplosionThreat[];
  enemies?: readonly Position[];
  blastRadius?: number;
  canPlaceBomb?: boolean;
  maxEscapeDepth?: number;
  bombCooldownMs?: number;
  allowWallBombing?: boolean;
  rng: () => number;
}

export const initialBotBrainState = (): BotBrainState => ({
  direction: STOPPED_MOVEMENT,
  directionUntilMs: 0,
  nextBombAtMs: 0,
});

export const isMoving = (m: MovementInput): boolean => m.up || m.down || m.left || m.right;

const keyOf = (x: number, y: number): string => `${x},${y}`;

function collectDanger(
  tiles: readonly (readonly TerrainType[])[],
  bombs: readonly BotBombThreat[],
  explosions: readonly BotExplosionThreat[],
): Set<string> {
  const danger = new Set<string>();
  for (const exp of explosions) for (const c of exp.cells) danger.add(keyOf(c.x, c.y));
  for (const bomb of bombs) {
    const { x, y } = bomb.position;
    danger.add(keyOf(x, y));
    for (const { dx, dy } of DIRS) {
      for (let d = 1; d <= bomb.blastRadius; d++) {
        const terrain = tiles[y + dy * d]?.[x + dx * d];
        if (!terrain || terrain === "WALL" || terrain === "INDESTRUCTIBLE") break;
        danger.add(keyOf(x + dx * d, y + dy * d));
        if (terrain === "DESTRUCTIBLE") break;
      }
    }
  }
  return danger;
}

function touchesDanger(pos: { x: number; y: number }, danger: ReadonlySet<string>): boolean {
  if (danger.size === 0) return false;
  for (let y = Math.floor(pos.y - HITBOX_MARGIN); y <= Math.floor(pos.y + HITBOX_MARGIN); y++) {
    for (let x = Math.floor(pos.x - HITBOX_MARGIN); x <= Math.floor(pos.x + HITBOX_MARGIN); x++) {
      if (danger.has(keyOf(x, y))) return true;
    }
  }
  return false;
}

/** Alinea el eje perpendicular al centro de la casilla antes de girar (evita atascos y temblor). */
function steerTo(
  pos: { x: number; y: number },
  tx: number,
  ty: number,
  step?: (typeof DIRS)[number],
  fallback?: MovementInput,
): MovementInput {
  const dx = tx + 0.5 - pos.x;
  const dy = ty + 0.5 - pos.y;
  if (!step) {
    if (Math.abs(dx) > CENTER_TOLERANCE && Math.abs(dx) >= Math.abs(dy)) {
      return dx > 0 ? DIRS[3].movement : DIRS[2].movement;
    }
    if (Math.abs(dy) > CENTER_TOLERANCE) {
      return dy > 0 ? DIRS[1].movement : DIRS[0].movement;
    }
    return STOPPED_MOVEMENT;
  }
  if (step.dx === 0 && Math.abs(dx) > CENTER_TOLERANCE) {
    return dx > 0 ? DIRS[3].movement : DIRS[2].movement;
  }
  if (step.dy === 0 && Math.abs(dy) > CENTER_TOLERANCE) {
    return dy > 0 ? DIRS[1].movement : DIRS[0].movement;
  }
  return fallback ?? step.movement;
}

function findEscape(
  tiles: readonly (readonly TerrainType[])[],
  sx: number,
  sy: number,
  bombTiles: ReadonlySet<string>,
  danger: ReadonlySet<string>,
  maxDepth: number,
  rng: () => number,
  preferred?: (typeof DIRS)[number],
): (typeof DIRS)[number] | null {
  const offset = Math.floor(rng() * DIRS.length);
  const ordered = [
    ...(preferred ? [preferred] : []),
    ...DIRS.map((_, i) => DIRS[(i + offset) % DIRS.length]!).filter((s) => s !== preferred),
  ];
  const visited = new Set<string>([keyOf(sx, sy)]);
  const queue: Array<{ x: number; y: number; depth: number; first?: (typeof DIRS)[number] }> = [
    { x: sx, y: sy, depth: 0 },
  ];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i]!;
    if (cur.depth >= maxDepth) continue;
    for (const step of cur.depth === 0 ? ordered : DIRS) {
      const nx = cur.x + step.dx;
      const ny = cur.y + step.dy;
      const k = keyOf(nx, ny);
      if (visited.has(k) || tiles[ny]?.[nx] !== "FLOOR" || bombTiles.has(k)) continue;
      const first = cur.first ?? step;
      if (!danger.has(k)) return first;
      visited.add(k);
      queue.push({ x: nx, y: ny, depth: cur.depth + 1, first });
    }
  }
  return null;
}

/**
 * Cerebro compartido (Práctica activa y demo de Rules): escapa de explosiones
 * alineándose al centro al girar, solo bombea si tiene salida segura y alterna
 * paseos con pausas breves para resultar natural y alcanzable.
 */
export function nextSharedBotDecision(
  state: BotBrainState,
  inputs: BotBrainInputs,
): BotBrainResult {
  const {
    nowMs,
    tiles,
    position,
    alive,
    blocked,
    bombs,
    explosions = [],
    enemies = [],
    blastRadius = 1,
    canPlaceBomb = true,
    maxEscapeDepth = 4,
    bombCooldownMs = BOT_AI_TUNING.bombCooldownMs,
    allowWallBombing = false,
    rng,
  } = inputs;

  if (!alive) return { state, decision: { movement: STOPPED_MOVEMENT, placeBomb: false } };

  const activeBombs = bombs ?? [];
  const tx = Math.floor(position.x);
  const ty = Math.floor(position.y);
  const curKey = keyOf(tx, ty);
  const bombTiles = new Set<string>(activeBombs.map((b) => keyOf(b.position.x, b.position.y)));
  const danger = collectDanger(tiles, activeBombs, explosions);

  const curStep = DIRS.find(
    (s) =>
      s.movement.up === state.direction.up &&
      s.movement.down === state.direction.down &&
      s.movement.left === state.direction.left &&
      s.movement.right === state.direction.right,
  );

  // 1. Escapar de peligro activo o centrarse si la hitbox roza fuego vecino.
  if (danger.has(curKey)) {
    const esc = findEscape(tiles, tx, ty, bombTiles, danger, maxEscapeDepth + 2, rng, curStep);
    const movement = esc ? steerTo(position, tx, ty, esc) : STOPPED_MOVEMENT;
    return {
      state: { ...state, direction: movement, directionUntilMs: nowMs + 250 },
      decision: { movement, placeBomb: false },
    };
  }
  if (touchesDanger(position, danger)) {
    const movement = steerTo(position, tx, ty);
    return {
      state: { ...state, direction: movement, directionUntilMs: nowMs + 250 },
      decision: { movement, placeBomb: false },
    };
  }

  let { direction, directionUntilMs, nextBombAtMs } = state;

  // 2. Poner bomba junto a cajas destructibles o jugadores cercanos solo si existe escapatoria segura.
  const hasTarget =
    DIRS.some(({ dx, dy }) => {
      const t = tiles[ty + dy]?.[tx + dx];
      return t === "DESTRUCTIBLE" || (allowWallBombing && t !== "FLOOR");
    }) || enemies.some((e) => Math.abs(Math.floor(e.x) - tx) + Math.abs(Math.floor(e.y) - ty) <= 1);
  if (canPlaceBomb && nowMs >= nextBombAtMs && !bombTiles.has(curKey) && hasTarget) {
    const projDanger = collectDanger(
      tiles,
      [...activeBombs, { position: { x: tx, y: ty }, blastRadius }],
      explosions,
    );
    const esc = findEscape(
      tiles,
      tx,
      ty,
      new Set([...bombTiles, curKey]),
      projDanger,
      maxEscapeDepth,
      rng,
    );
    if (esc) {
      const movement = steerTo(position, tx, ty, esc);
      return {
        state: {
          direction: movement,
          directionUntilMs: nowMs + 250,
          nextBombAtMs: nowMs + bombCooldownMs,
        },
        decision: { movement, placeBomb: true },
      };
    }
  }

  // 3. Deambular por pasillos seguros con pausas breves cuando no hay peligro.
  const nextUnsafe =
    curStep !== undefined &&
    (tiles[ty + curStep.dy]?.[tx + curStep.dx] !== "FLOOR" ||
      bombTiles.has(keyOf(tx + curStep.dx, ty + curStep.dy)) ||
      danger.has(keyOf(tx + curStep.dx, ty + curStep.dy)));

  if (blocked || nowMs >= directionUntilMs || nextUnsafe) {
    if (
      bombs !== undefined &&
      !blocked &&
      danger.size === 0 &&
      isMoving(direction) &&
      rng() < BOT_AI_TUNING.idleChance
    ) {
      return {
        state: {
          direction: STOPPED_MOVEMENT,
          directionUntilMs:
            nowMs + BOT_AI_TUNING.idleMinMs + Math.floor(rng() * BOT_AI_TUNING.idleJitterMs),
          nextBombAtMs,
        },
        decision: { movement: STOPPED_MOVEMENT, placeBomb: false },
      };
    }
    const safe = DIRS.filter(({ dx, dy }) => {
      const k = keyOf(tx + dx, ty + dy);
      return tiles[ty + dy]?.[tx + dx] === "FLOOR" && !bombTiles.has(k) && !danger.has(k);
    });
    if (safe.length === 0) {
      const movement = danger.size > 0 ? steerTo(position, tx, ty) : STOPPED_MOVEMENT;
      return {
        state: { direction: movement, directionUntilMs: nowMs + 250, nextBombAtMs },
        decision: { movement, placeBomb: false },
      };
    }
    const alt = safe.filter((s) => s !== curStep);
    const pool = alt.length > 0 ? alt : safe;
    direction = pool[Math.floor(rng() * pool.length) % pool.length]!.movement;
    directionUntilMs =
      nowMs + BOT_AI_TUNING.walkMinMs + Math.floor(rng() * BOT_AI_TUNING.walkJitterMs);
  }

  const activeStep = DIRS.find(
    (s) =>
      s.movement.up === direction.up &&
      s.movement.down === direction.down &&
      s.movement.left === direction.left &&
      s.movement.right === direction.right,
  );
  const movement = activeStep ? steerTo(position, tx, ty, activeStep, direction) : direction;
  return {
    state: { direction, directionUntilMs, nextBombAtMs },
    decision: { movement, placeBomb: false },
  };
}
