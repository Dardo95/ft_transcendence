/**
 * Grid BFS pathfinder for tap/click-to-move navigation, falling back to the
 * nearest reachable tile when the target is blocked or isolated.
 */

import { TileType } from '../map/types';

export interface GridPosition {
  x: number;
  y: number;
}

export interface PathfindingBomb {
  position: GridPosition;
}

/**
 * Finds a shortest grid path via BFS, or the reachable tile closest to `target`
 * by Manhattan distance (ties broken by fewest steps). Only FLOOR tiles are
 * walkable; bombs block movement except on `start` so the player can step off
 * a freshly placed bomb.
 */
export function findShortestTilePath(
  map: readonly (readonly number[])[],
  start: GridPosition,
  target: GridPosition,
  bombs: readonly PathfindingBomb[] = []
): GridPosition[] {
  const height = map.length;
  const width = map[0]?.length ?? 0;

  if (
    width === 0 ||
    height === 0 ||
    !isInside(map, start.x, start.y) ||
    !isInside(map, target.x, target.y)
  ) {
    return [];
  }

  const startIndex = start.y * width + start.x;
  const blockedBombs = new Set(
    bombs
      .filter(
        (bomb) =>
          Number.isInteger(bomb.position.x) &&
          Number.isInteger(bomb.position.y) &&
          isInside(map, bomb.position.x, bomb.position.y)
      )
      .map((bomb) => bomb.position.y * width + bomb.position.x)
  );

  const isWalkable = (x: number, y: number): boolean => {
    if (!isInside(map, x, y) || map[y][x] !== TileType.FLOOR) {
      return false;
    }

    const index = y * width + x;
    return index === startIndex || !blockedBombs.has(index);
  };

  const total = width * height;
  const distances = new Int32Array(total).fill(-1);
  const previous = new Int32Array(total).fill(-1);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  // Allow starting on the current tile even if a bomb was just placed there;
  // neighboring tiles must still be walkable.
  distances[startIndex] = 0;
  queue[tail++] = startIndex;

  const directions: readonly GridPosition[] = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
  ];

  while (head < tail) {
    const current = queue[head++];
    const x = current % width;
    const y = Math.floor(current / width);

    for (const direction of directions) {
      const nextX = x + direction.x;
      const nextY = y + direction.y;

      if (!isWalkable(nextX, nextY)) {
        continue;
      }

      const nextIndex = nextY * width + nextX;
      if (distances[nextIndex] !== -1) {
        continue;
      }

      distances[nextIndex] = distances[current] + 1;
      previous[nextIndex] = current;
      queue[tail++] = nextIndex;
    }
  }

  // Pick the reachable tile with the lowest Manhattan distance to target;
  // BFS order breaks ties by fewest steps from start.
  let bestIndex = startIndex;
  let bestManhattan = manhattan(start.x, start.y, target.x, target.y);
  let bestSteps = 0;

  for (let index = 0; index < tail; index++) {
    const candidate = queue[index];
    const candidateX = candidate % width;
    const candidateY = Math.floor(candidate / width);
    const candidateManhattan = manhattan(
      candidateX,
      candidateY,
      target.x,
      target.y
    );
    const candidateSteps = distances[candidate];

    if (
      candidateManhattan < bestManhattan ||
      (candidateManhattan === bestManhattan && candidateSteps < bestSteps)
    ) {
      bestIndex = candidate;
      bestManhattan = candidateManhattan;
      bestSteps = candidateSteps;
    }
  }

  const reversedPath: GridPosition[] = [];
  let cursor = bestIndex;

  while (cursor !== -1) {
    reversedPath.push({
      x: cursor % width,
      y: Math.floor(cursor / width),
    });

    if (cursor === startIndex) {
      break;
    }

    cursor = previous[cursor];
  }

  return reversedPath.reverse();
}

function isInside(
  map: readonly (readonly number[])[],
  x: number,
  y: number
): boolean {
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    y >= 0 &&
    y < map.length &&
    x >= 0 &&
    x < (map[y]?.length ?? 0)
  );
}

function manhattan(x1: number, y1: number, x2: number, y2: number): number {
  return Math.abs(x1 - x2) + Math.abs(y1 - y2);
}
