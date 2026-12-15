/**
 * Asset URL manifests and async loader for bomb, explosion, and power-up textures.
 */

import { Assets, type Texture } from 'pixi.js';

export const BOMB_FRAME_URLS = [
  '/game/fx/bomb_pressure_cooker_1.png',
  '/game/fx/bomb_pressure_cooker_2.png',
  '/game/fx/bomb_pressure_cooker_3.png',
  '/game/fx/bomb_pressure_cooker_4.png',
  '/game/fx/bomb_pressure_cooker_5.png',
  '/game/fx/bomb_pressure_cooker_6.png',
  '/game/fx/bomb_pressure_cooker_7.png',
] as const;

export const FX_TEXTURES = {
  bomb: '/game/fx/bomb_pressure_cooker.png',
  explosionCenter: '/game/fx/explosion_center.png',
  explosionHorizontalLeft: '/game/fx/explosion_horizontal_left.png',
  explosionHorizontalBetween: '/game/fx/explosion_horizontal_between.png',
  explosionHorizontalRight: '/game/fx/explosion_horizontal_right.png',
  explosionVerticalUp: '/game/fx/explosion_vertical_up.png',
  explosionVerticalBetween: '/game/fx/explosion_vertical_between.png',
  explosionVerticalDown: '/game/fx/explosion_vertical_down.png',
  powerUpExtraBomb: '/game/items/powerup_extrabomb.png',
  powerUpBlastRadius: '/game/items/powerup_range.png',
  powerUpSpeed: '/game/items/powerup_speed.png',
} as const;

export type FxTextureName = keyof typeof FX_TEXTURES;
export type FxTextureMap = Partial<Record<FxTextureName, Texture>> & {
  bombFrames?: Texture[];
};

async function loadTexture(url: string): Promise<Texture> {
  const texture = await Assets.load<Texture>(url);

  texture.source.scaleMode = 'linear';
  texture.source.autoGenerateMipmaps = false;

  return texture;
}

/** Loads all FX textures and animated bomb frames, tolerating individual asset failures. */
export async function loadFxTextures(): Promise<FxTextureMap> {
  const results = await Promise.allSettled(
    Object.entries(FX_TEXTURES).map(async ([name, url]) => {
      const texture = await loadTexture(url);
      return [name, texture] as const;
    })
  );

  const textures: FxTextureMap = {};

  for (const result of results) {
    if (result.status === 'fulfilled') {
      const [name, texture] = result.value;
      textures[name as FxTextureName] = texture;
    } else {
      console.error('[bombs] Failed to load fx texture:', result.reason);
    }
  }

  const bombFrameResults = await Promise.allSettled(
    BOMB_FRAME_URLS.map((url) => loadTexture(url))
  );

  const bombFrames: Texture[] = [];

  for (const result of bombFrameResults) {
    if (result.status === 'fulfilled') {
      bombFrames.push(result.value);
    } else {
      console.error('[bombs] Failed to load bomb frame:', result.reason);
    }
  }

  textures.bombFrames = bombFrames;

  return textures;
}
