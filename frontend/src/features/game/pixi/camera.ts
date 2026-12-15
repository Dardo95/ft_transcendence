/**
 * Pure camera math for whole-map viewport fitting, clamped player tracking,
 * and frame-rate-independent exponential smoothing.
 */

export interface CameraViewport {
  width: number;
  height: number;
}

export interface CameraTarget {
  /** Focal point in pixels (typically the local player's center). */
  x: number;
  y: number;
}

export interface MapViewportFit {
  scale: number;
  offset: { x: number; y: number };
}

/** Computes scale and centered offset to fit the whole map without upscaling. */
export function computeMapViewportFit(
  mapWidth: number,
  mapHeight: number,
  viewport: CameraViewport
): MapViewportFit {
  const scale = Math.min(
    1,
    viewport.width / mapWidth,
    viewport.height / mapHeight
  );

  return {
    scale,
    offset: {
      x: Math.round((viewport.width - mapWidth * scale) / 2),
      y: Math.round((viewport.height - mapHeight * scale) / 2),
    },
  };
}

/**
 * Computes scene offset in pixels to center smaller maps or follow `target`
 * while clamping to map bounds so empty space outside the board never shows.
 */
export function computeSceneOffset(
  mapWidth: number,
  mapHeight: number,
  viewport: CameraViewport,
  target: CameraTarget
): { x: number; y: number } {
  return {
    x: computeAxisOffset(mapWidth, viewport.width, target.x),
    y: computeAxisOffset(mapHeight, viewport.height, target.y),
  };
}

function computeAxisOffset(
  mapSize: number,
  viewportSize: number,
  focus: number
): number {
  if (mapSize <= viewportSize) {
    return Math.round((viewportSize - mapSize) / 2);
  }

  // Clamp focus so valid offsets stay within [viewportSize - mapSize, 0].
  const half = Math.round(viewportSize / 2);
  const clamped = clamp(focus, half, mapSize - half);
  return -clamped + half;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Frame-rate-independent exponential smoothing toward `target`. */
export function approach(
  current: number,
  target: number,
  factor: number,
  deltaMs: number
): number {
  const t = 1 - Math.exp(-factor * (deltaMs / 1000));
  return current + (target - current) * t;
}
