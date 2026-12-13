/**
 * Maps shared `PowerUpType` values to their corresponding FX texture keys.
 */

import type { PowerUpType } from '@transcendence/shared';

import type { FxTextureName } from './textures';

/** Returns the texture key for a power-up type, or `null` for unknown types so the layer skips them safely. */
export function powerUpTextureName(type: PowerUpType): FxTextureName | null {
  switch (type) {
    case 'EXTRA_BOMB':
      return 'powerUpExtraBomb';
    case 'BLAST_RADIUS':
      return 'powerUpBlastRadius';
    case 'SPEED':
      return 'powerUpSpeed';
    default:
      return null;
  }
}
