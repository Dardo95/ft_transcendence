/**
 * Thin demo adapter over the shared bot decision engine in `@transcendence/shared`.
 */

import {
  initialBotBrainState,
  isMoving,
  nextSharedBotDecision,
  STOPPED_MOVEMENT,
  type BotBombThreat,
  type BotBrainResult,
  type BotBrainState,
  type BotDecision,
  type BotExplosionThreat,
  type Position,
  type TerrainType,
} from '@transcendence/shared';

import { TileType } from '../map/types';

export {
  initialBotBrainState,
  isMoving,
  STOPPED_MOVEMENT,
  type BotBrainResult,
  type BotBrainState,
  type BotDecision,
};

export interface BotBrainInputs {
  nowMs: number;
  map: readonly number[][];
  position: { x: number; y: number };
  alive: boolean;
  blocked: boolean;
  bombs?: readonly BotBombThreat[];
  explosions?: readonly BotExplosionThreat[];
  enemies?: readonly Position[];
  blastRadius?: number;
  canPlaceBomb?: boolean;
  allowWallBombing?: boolean;
  rng: () => number;
}

function toTerrain(tile: number | undefined): TerrainType {
  switch (tile) {
    case TileType.FLOOR:
      return 'FLOOR';
    case TileType.DESTRUCTIBLE:
      return 'DESTRUCTIBLE';
    case TileType.INDESTRUCTIBLE:
      return 'INDESTRUCTIBLE';
    default:
      return 'WALL';
  }
}

/** Runs one bot decision step using numeric demo tile maps. */
export function nextBotDecision(
  state: BotBrainState,
  inputs: BotBrainInputs
): BotBrainResult {
  return nextSharedBotDecision(state, {
    ...inputs,
    tiles: inputs.map.map((row) => row.map(toTerrain)),
    allowWallBombing: inputs.allowWallBombing ?? inputs.bombs === undefined,
  });
}
