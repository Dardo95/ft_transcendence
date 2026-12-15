/**
 * Plain-text arena map parser and validator.
 * Used by: backend `MapRegistryService` and frontend Rules demo (`demo-map.ts`).
 */

import { MAP_LIMITS } from "./defaults.js";
import { PLAYER_LIMITS } from "./limits.js";
import type { Position, TerrainType } from "./game.js";

export interface LoadedMap {
  id: string;
  width: number;
  height: number;
  tiles: TerrainType[][];
  spawnPoints: Record<number, Position>;
}

const MAP_SYMBOLS: Record<string, TerrainType> = {
  ".": "FLOOR",
  "#": "WALL",
  O: "DESTRUCTIBLE",
  X: "INDESTRUCTIBLE",
  // Legacy alias kept for older test fixtures.
  "+": "DESTRUCTIBLE",
};

/** Parses and validates a plain-text map (`.`, `#`, `O`, `X`, and spawns `1..4`). */
export function parseMapText(mapId: string, rawText: string): LoadedMap {
  const lines = rawText
    .replace(/^\uFEFF/, "")
    .replace(/\r/g, "")
    .split("\n");

  // Allow trailing blank lines at EOF.
  while (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }

  if (lines.length < MAP_LIMITS.minHeight) {
    throw new Error(`Map ${mapId}: too few rows`);
  }

  const width = lines[0].length;
  const height = lines.length;

  if (width < MAP_LIMITS.minWidth) {
    throw new Error(`Map ${mapId}: too few columns`);
  }

  if (width > MAP_LIMITS.maxWidth) {
    throw new Error(`Map ${mapId}: width ${width} exceeds maximum ${MAP_LIMITS.maxWidth}`);
  }

  if (height > MAP_LIMITS.maxHeight) {
    throw new Error(`Map ${mapId}: height ${height} exceeds maximum ${MAP_LIMITS.maxHeight}`);
  }

  const spawnPoints: Record<number, Position> = {};
  const tiles: TerrainType[][] = [];

  for (let y = 0; y < height; y++) {
    const line = lines[y];

    if (line.length !== width) {
      throw new Error(`Map ${mapId}: row ${y + 1} has an invalid width`);
    }

    const tileRow: TerrainType[] = [];

    for (let x = 0; x < width; x++) {
      const symbol = line[x];

      if ("1234".includes(symbol)) {
        const spawnId = Number(symbol);

        if (spawnPoints[spawnId]) {
          throw new Error(`Map ${mapId}: duplicate spawn ${spawnId}`);
        }

        spawnPoints[spawnId] = { x, y };
        tileRow.push("FLOOR");
        continue;
      }

      const terrain = MAP_SYMBOLS[symbol];

      if (!terrain) {
        throw new Error(`Map ${mapId}: invalid symbol "${symbol}" at (${x}, ${y})`);
      }

      tileRow.push(terrain);
    }

    tiles.push(tileRow);
  }

  for (let spawnId = 1; spawnId <= PLAYER_LIMITS.maxPlayersPerMatch; spawnId++) {
    if (!spawnPoints[spawnId]) {
      throw new Error(`Map ${mapId}: missing spawn ${spawnId}`);
    }
  }

  return {
    id: mapId,
    width,
    height,
    tiles,
    spawnPoints,
  };
}
