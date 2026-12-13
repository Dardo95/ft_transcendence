/**
 * Manages player sprite lifecycles, roster color assignment, and mounting
 * bodies into `worldLayer` and nameplates into `labelLayer`.
 */

import type { GamePlayerSnapshot } from '@transcendence/shared';
import { Container } from 'pixi.js';

import { PlayerSprite } from './PlayerSprite';
import type { PlayerTextureMap } from './textures';
import { PLAYER_COLORS, PLAYER_DIRECTIONS, type PlayerColor } from './types';

/** Synchronizes `PlayerSprite` instances against incoming player snapshots. */
export class PlayerLayer extends Container {
  private readonly sprites = new Map<string, PlayerSprite>();
  private readonly colorById = new Map<string, PlayerColor>();
  // External layers: bodies live in `worldLayer` (Y-sorted with tiles),
  // nameplates live in `labelLayer` (always above obstacles).
  private readonly worldLayer: Container;
  private readonly labelLayer: Container;

  private textures: PlayerTextureMap = {};
  private labelsVisible = true;
  private highlightedPlayerId: string | null = null;

  constructor(worldLayer: Container, labelLayer: Container) {
    super();
    this.worldLayer = worldLayer;
    this.labelLayer = labelLayer;
  }

  setTextures(textures: PlayerTextureMap): void {
    this.textures = textures;
  }

  setPlayers(players: readonly GamePlayerSnapshot[]): void {
    const currentIds = new Set(players.map((player) => player.id));

    for (const [id, sprite] of this.sprites) {
      if (currentIds.has(id)) {
        continue;
      }

      // Neither body nor nameplate are children of this container, so detach
      // and destroy both explicitly.
      sprite.removeFromParent();
      sprite.nameGroup.removeFromParent();
      sprite.nameGroup.destroy({ children: true });
      sprite.destroy({ children: true });
      this.sprites.delete(id);
      this.colorById.delete(id);
    }

    for (const player of players) {
      const existing = this.sprites.get(player.id);

      if (existing) {
        existing.setPlayer(player);
        continue;
      }

      const color = this.assignColor(player.id, player.color);
      const textures = this.textures[color];

      if (
        !textures ||
        !PLAYER_DIRECTIONS.some((direction) => Boolean(textures[direction]))
      ) {
        continue;
      }

      const sprite = new PlayerSprite(player, textures, color);
      sprite.setLabelsVisible(this.labelsVisible);
      sprite.setHighlighted(player.id === this.highlightedPlayerId);

      this.sprites.set(player.id, sprite);
      this.worldLayer.addChild(sprite);
      this.labelLayer.addChild(sprite.nameGroup);
    }
  }

  setLabelsVisible(visible: boolean): void {
    this.labelsVisible = visible;

    for (const sprite of this.sprites.values()) {
      sprite.setLabelsVisible(visible);
    }
  }

  /** Marks the focused player so its sprite shows the color ring. */
  setHighlightedPlayer(playerId: string | null): void {
    if (this.highlightedPlayerId === playerId) {
      return;
    }

    this.highlightedPlayerId = playerId;

    for (const [id, sprite] of this.sprites) {
      sprite.setHighlighted(id === playerId);
    }
  }

  update(deltaMs: number): void {
    for (const sprite of this.sprites.values()) {
      sprite.update(deltaMs);
    }
  }

  private assignColor(playerId: string, preferred?: PlayerColor): PlayerColor {
    const existing = this.colorById.get(playerId);

    if (existing) {
      return existing;
    }

    const used = new Set(this.colorById.values());
    const color =
      preferred && !used.has(preferred)
        ? preferred
        : (PLAYER_COLORS.find((item) => !used.has(item)) ?? PLAYER_COLORS[0]);

    this.colorById.set(playerId, color);

    return color;
  }
}
