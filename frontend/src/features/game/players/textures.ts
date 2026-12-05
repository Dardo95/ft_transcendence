import { Assets, type Texture } from 'pixi.js';

import {
  PLAYER_COLORS,
  PLAYER_DIRECTIONS,
  type PlayerColor,
  type PlayerDirection,
  type PlayerTextureSet,
} from './types';

export const PLAYER_TEXTURES: Record<
  PlayerColor,
  Record<PlayerDirection, string>
> = {
  blue: {
    DOWN: '/game/characters/char_blue_spritesheet.png',
    UP: '/game/characters/char_blue_back_spritesheet.png',
    LEFT: '/game/characters/char_blue_left_spritesheet.png',
    RIGHT: '/game/characters/char_blue_right_spritesheet.png',
  },
  green: {
    DOWN: '/game/characters/char_green_spritesheet.png',
    UP: '/game/characters/char_green_back_spritesheet.png',
    LEFT: '/game/characters/char_green_left_spritesheet.png',
    RIGHT: '/game/characters/char_green_right_spritesheet.png',
  },
  red: {
    DOWN: '/game/characters/char_red_spritesheet.png',
    UP: '/game/characters/char_red_back_spritesheet.png',
    LEFT: '/game/characters/char_red_left_spritesheet.png',
    RIGHT: '/game/characters/char_red_right_spritesheet.png',
  },
  yellow: {
    DOWN: '/game/characters/char_yellow_spritesheet.png',
    UP: '/game/characters/char_yellow_back_spritesheet.png',
    LEFT: '/game/characters/char_yellow_left_spritesheet.png',
    RIGHT: '/game/characters/char_yellow_right_spritesheet.png',
  },
};

export type PlayerTextureMap = Partial<Record<PlayerColor, PlayerTextureSet>>;

export async function loadPlayerTextures(): Promise<PlayerTextureMap> {
  const requests = PLAYER_COLORS.flatMap((color) =>
    PLAYER_DIRECTIONS.map((direction) => ({
      color,
      direction,
      url: PLAYER_TEXTURES[color][direction],
    }))
  );

  const results = await Promise.allSettled(
    requests.map(async ({ color, direction, url }) => {
      const texture = await Assets.load<Texture>(url);

      texture.source.scaleMode = 'nearest';
      texture.source.autoGenerateMipmaps = false;

      return [color, direction, texture] as const;
    })
  );

  const textures: PlayerTextureMap = {};

  for (const result of results) {
    if (result.status === 'fulfilled') {
      const [color, direction, texture] = result.value;
      const textureSet = textures[color] ?? {};
      textureSet[direction] = texture;
      textures[color] = textureSet;
    } else {
      console.error('[players] Failed to load player texture:', result.reason);
    }
  }

  return textures;
}
