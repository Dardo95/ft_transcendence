/**
 * Pure HUD view-model builders, match clock formatting, and alert window helpers.
 */
import {
  GAME_DEFAULTS,
  TIMING_DEFAULTS,
  PLAYER_LIMITS,
  type BombSnapshot,
  type GamePlayerSnapshot,
  type PlayerColor,
} from '@transcendence/shared';

import type { HudStatKey } from './hudGate';

export const MATCH_DURATION_MS = GAME_DEFAULTS.matchDurationMs;

/**
 * Brief HUD flash event cleared after `TIMING_DEFAULTS.hudFlashMs`:
 * `statUp` highlights upgraded stat boxes; `bombRejected` flashes bomb capacity.
 */
export type HudFlash =
  { kind: 'statUp'; stats: readonly HudStatKey[] } | { kind: 'bombRejected' };

/** Returns true if the given stat box should highlight for the active HUD flash. */
export function isStatHighlighted(
  flash: HudFlash | null,
  key: HudStatKey
): boolean {
  if (flash === null) {
    return false;
  }

  if (flash.kind === 'bombRejected') {
    return key === 'capacity';
  }

  return flash.stats.includes(key);
}

export interface LocalHud {
  id: string;
  name: string;
  color?: PlayerColor;
  isBot: boolean;
  alive: boolean;
  bombCapacity: number;
  availableBombs: number;
  blastRadius: number;
  speed: number;
}

export interface RivalHud {
  id: string;
  name: string;
  color?: PlayerColor;
  isBot: boolean;
  alive: boolean;
}

export interface HudModel {
  local: LocalHud | null;
  rivals: RivalHud[];
  /** Full roster with stats (used by spectator fullscreen HUD). */
  players: LocalHud[];
  playersRemaining: number;
  clockMs: number;
  isOvertime: boolean;
  overtimeElapsedMs: number;
  mapWidth: number;
  mapHeight: number;
  mapId: string;
  gameId: string;
}

export interface HudModelOptions {
  durationMs?: number;
  isOvertime?: boolean;
  map?: readonly number[][];
  mapWidth?: number;
  mapHeight?: number;
  mapId?: string;
  gameId?: string;
}

/** Builds per-player HUD stats (available bombs, blast radius, speed). */
function buildPlayerHud(
  player: GamePlayerSnapshot,
  bombs: readonly BombSnapshot[]
): LocalHud {
  const activeOwnBombs = bombs.filter(
    (bomb) => bomb.ownerId === player.id
  ).length;

  return {
    id: player.id,
    name: player.displayName ?? player.id,
    ...(player.color ? { color: player.color } : {}),
    isBot: player.isBot,
    alive: player.alive,
    bombCapacity: player.bombCapacity,
    availableBombs: Math.max(0, player.bombCapacity - activeOwnBombs),
    blastRadius: player.blastRadius,
    speed: player.speed,
  };
}

/** Builds the local player's HUD state (available bombs = capacity minus active bombs). */
export function buildLocalHud(
  players: readonly GamePlayerSnapshot[],
  bombs: readonly BombSnapshot[],
  localPlayerId: string
): LocalHud {
  const local = players.find((player) => player.id === localPlayerId);

  if (!local) {
    throw new Error(`[hudModel] Local player not found: ${localPlayerId}`);
  }

  return buildPlayerHud(local, bombs);
}

/** Builds up to 3 rival entries (excluding the local player). */
export function buildRivalHud(
  players: readonly GamePlayerSnapshot[],
  localPlayerId: string
): RivalHud[] {
  return players
    .filter((player) => player.id !== localPlayerId)
    .slice(0, 3)
    .map((player) => ({
      id: player.id,
      name: player.displayName ?? player.id,
      ...(player.color ? { color: player.color } : {}),
      isBot: player.isBot,
      alive: player.alive,
    }));
}

export function countAlivePlayers(
  players: readonly GamePlayerSnapshot[]
): number {
  return players.filter((player) => player.alive).length;
}

/** Returns remaining match time in milliseconds, clamped to 0. */
export function remainingMatchMs(
  elapsedMs: number,
  durationMs: number = MATCH_DURATION_MS
): number {
  return Math.max(0, durationMs - elapsedMs);
}

/** Formats the match clock as "MM:SS" in regulation and "+MM:SS" in overtime. */
export function formatMatchClock(
  model: Pick<HudModel, 'clockMs' | 'isOvertime' | 'overtimeElapsedMs'>
): string {
  if (model.isOvertime) {
    return `+${formatClock(model.overtimeElapsedMs)}`;
  }

  return formatClock(model.clockMs);
}

/** Returns true during the opening `windowMs` of sudden-death overtime. */
export function showSuddenDeathAlert(
  model: Pick<HudModel, 'isOvertime' | 'overtimeElapsedMs'>,
  windowMs = TIMING_DEFAULTS.gameWarningWindowMs
): boolean {
  return model.isOvertime && model.overtimeElapsedMs < windowMs;
}

/** Returns true for the first `windowMs` after entering the final-seconds threshold (pre-overtime). */
export function showFinalSecondsAlert(
  model: Pick<HudModel, 'isOvertime' | 'clockMs'>,
  thresholdMs = 20_000,
  windowMs = TIMING_DEFAULTS.gameWarningWindowMs
): boolean {
  return (
    !model.isOvertime &&
    model.clockMs > thresholdMs - windowMs &&
    model.clockMs <= thresholdMs
  );
}

/** Formats milliseconds as "MM:SS" rounded up (e.g. 165000 -> "02:45"). */
export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Builds the complete HUD model consumed by the topbar, sidebar, and fullscreen overlay. */
export function buildHudModel(
  players: readonly GamePlayerSnapshot[],
  bombs: readonly BombSnapshot[],
  localPlayerId: string | null,
  elapsedMs: number,
  {
    durationMs = MATCH_DURATION_MS,
    isOvertime = false,
    map,
    mapWidth,
    mapHeight,
    mapId = 'MAP1',
    gameId = 'demo',
  }: HudModelOptions = {}
): HudModel {
  const local =
    localPlayerId !== null
      ? buildLocalHud(players, bombs, localPlayerId)
      : null;
  const rivals =
    localPlayerId !== null
      ? buildRivalHud(players, localPlayerId)
      : players.slice(0, PLAYER_LIMITS.maxPlayersPerMatch).map((player) => ({
          id: player.id,
          name: player.displayName ?? player.id,
          ...(player.color ? { color: player.color } : {}),
          isBot: player.isBot,
          alive: player.alive,
        }));

  return {
    local,
    rivals,
    players: players.map((player) => buildPlayerHud(player, bombs)),
    playersRemaining: countAlivePlayers(players),
    clockMs: remainingMatchMs(elapsedMs, durationMs),
    isOvertime,
    overtimeElapsedMs: isOvertime ? Math.max(0, elapsedMs - durationMs) : 0,
    mapWidth: mapWidth ?? map?.[0]?.length ?? 0,
    mapHeight: mapHeight ?? map?.length ?? 0,
    mapId,
    gameId,
  };
}
