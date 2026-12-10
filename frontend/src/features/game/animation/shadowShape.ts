import { Graphics } from 'pixi.js';

import { TILE_SIZE } from '../map/TileMap';
import {
  SHADOW_COLOR,
  SHADOW_OFFSET_Y_RATIO,
  SHADOW_RING_ALPHAS,
  SHADOW_RING_RADII,
  SHADOW_RX_RATIO,
  SHADOW_RY_RATIO,
} from './motion';

/**
 * Elipse de suelo estilo lobby: su radial-gradient aproximado con
 * anillos concéntricos. Se dibuja una vez; por frame solo cambian
 * `scale.x` y `alpha` desde `motion.ts`.
 */
export function createFloorShadow(): Graphics {
  const shadow = new Graphics();
  const offsetY = TILE_SIZE * SHADOW_OFFSET_Y_RATIO;
  const radiusX = TILE_SIZE * SHADOW_RX_RATIO;
  const radiusY = TILE_SIZE * SHADOW_RY_RATIO;

  for (let i = 0; i < SHADOW_RING_RADII.length; i++) {
    const ring = SHADOW_RING_RADII[i];

    shadow.ellipse(0, offsetY, radiusX * ring, radiusY * ring);
    shadow.fill({ color: SHADOW_COLOR, alpha: SHADOW_RING_ALPHAS[i] });
  }

  return shadow;
}
