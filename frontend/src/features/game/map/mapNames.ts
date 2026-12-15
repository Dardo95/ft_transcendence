/**
 * Shared map display names used across the lobby and stats views.
 */

import type { MapId } from '@transcendence/shared';

/** Proper display names for each arena map (invariant across locales). */
export const MAP_NAMES: Record<MapId, string> = {
  map1: 'Classic Arena',
  map2: 'Maze Arena',
  map3: 'Four Sections Arena',
};
