/**
 * Loads idle and walk-cycle character textures for all player colors and directions.
 */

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

/** Filename segment for directional walk frames (e.g. `char_blue-front_walk_1.png`). */
const WALK_SEGMENT: Record<PlayerDirection, string> = {
  DOWN: 'front',
  UP: 'back',
  LEFT: 'left',
  RIGHT: 'right',
};

const WALK_FRAME_COUNT = 3;

function walkUrl(
  color: PlayerColor,
  direction: PlayerDirection,
  frame: number
): string {
  const segment = WALK_SEGMENT[direction];

  return `/game/characters/char_${color}-${segment}_walk_${frame}.png`;
}

async function loadGameTexture(url: string): Promise<Texture> {
  const texture = await Assets.load<Texture>(url);

  texture.source.scaleMode = 'linear';
  texture.source.autoGenerateMipmaps = false;

  return texture;
}

/** Loads idle and walk-cycle textures for every player color and facing direction. */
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
      const texture = await loadGameTexture(url);

      return [color, direction, texture] as const;
    })
  );

  const textures: PlayerTextureMap = {};

  for (const result of results) {
    if (result.status === 'fulfilled') {
      const [color, direction, texture] = result.value;
      const textureSet = textures[color] ?? {};
      textureSet[direction] = { idle: texture, walk: [] };
      textures[color] = textureSet;
    } else {
      console.error('[players] Failed to load player texture:', result.reason);
    }
  }

  await attachWalkFrames(textures);

  return textures;
}

/** Attaches available walk frames to each direction, silently skipping missing assets. */
async function attachWalkFrames(textures: PlayerTextureMap): Promise<void> {
  const requests = PLAYER_COLORS.flatMap((color) =>
    PLAYER_DIRECTIONS.flatMap((direction) =>
      Array.from({ length: WALK_FRAME_COUNT }, (_, index) => ({
        color,
        direction,
        url: walkUrl(color, direction, index + 1),
      }))
    )
  );

  const results = await Promise.allSettled(
    requests.map(async ({ color, direction, url }) => {
      const texture = await loadGameTexture(url);

      return [color, direction, texture] as const;
    })
  );

  // `allSettled` preserves request order, keeping walk frames in 1..3 sequence.
  for (const result of results) {
    if (result.status === 'fulfilled') {
      const [color, direction, texture] = result.value;
      const frames = textures[color]?.[direction];

      if (frames) {
        frames.walk.push(texture);
      }
    }
  }
}
