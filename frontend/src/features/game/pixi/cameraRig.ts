/**
 * Camera framing controller that computes target offsets, snaps scene position,
 * and resizes the Pixi renderer to its container.
 */

import type { GamePlayerSnapshot } from '@transcendence/shared';
import type { WebGLRenderer } from 'pixi.js';

import { TILE_SIZE } from '../map/TileMap';
import type { GameScene } from './GameScene';
import {
  computeMapViewportFit,
  computeSceneOffset,
  type CameraViewport,
} from './camera';

/** Framing inputs resolved per call by `GameEngine` to avoid circular imports. */
export interface CameraAim {
  focused: GamePlayerSnapshot | null;
  local: GamePlayerSnapshot | null;
  fitWholeMap: boolean;
}

/** Engine-owned mutable refs shared with `CameraRig`. */
export interface CameraRigRefs {
  container: HTMLElement;
  renderer: WebGLRenderer;
  camera: { x: number; y: number };
  viewport: CameraViewport;
  mapSize: { width: number; height: number };
  getScene: () => GameScene | null;
  isDestroyed: () => boolean;
}

/** Computes camera framing (focused player, whole map, or local player) and applies viewport sizing. */
export class CameraRig {
  private readonly container: HTMLElement;
  private readonly renderer: WebGLRenderer;
  private readonly camera: { x: number; y: number };
  private readonly viewport: CameraViewport;
  private readonly mapSize: { width: number; height: number };
  private readonly getScene: () => GameScene | null;
  private readonly isDestroyed: () => boolean;

  constructor(refs: CameraRigRefs) {
    this.container = refs.container;
    this.renderer = refs.renderer;
    this.camera = refs.camera;
    this.viewport = refs.viewport;
    this.mapSize = refs.mapSize;
    this.getScene = refs.getScene;
    this.isDestroyed = refs.isDestroyed;
  }

  /** Returns the scene offset framing `aim`, or `null` if there is no target. */
  target(aim: CameraAim): { x: number; y: number } | null {
    const { focused, fitWholeMap, local } = aim;

    // A focused player overrides the whole-map framing.
    if (focused) {
      return computeSceneOffset(
        this.mapSize.width,
        this.mapSize.height,
        this.viewport,
        {
          x: focused.position.x * TILE_SIZE,
          y: focused.position.y * TILE_SIZE,
        }
      );
    }

    if (fitWholeMap) {
      return computeMapViewportFit(
        this.mapSize.width,
        this.mapSize.height,
        this.viewport
      ).offset;
    }

    if (!local) {
      return null;
    }

    return computeSceneOffset(
      this.mapSize.width,
      this.mapSize.height,
      this.viewport,
      {
        x: local.position.x * TILE_SIZE,
        y: local.position.y * TILE_SIZE,
      }
    );
  }

  /** Immediately snaps the scene to the target offset without smoothing. */
  snap(aim: CameraAim): void {
    const target = this.target(aim);

    if (!target) {
      return;
    }

    this.camera.x = target.x;
    this.camera.y = target.y;

    const scene = this.getScene();

    if (scene) {
      scene.x = this.camera.x;
      scene.y = this.camera.y;
    }
  }

  /** Resizes the renderer to the container and refits map scale and position. */
  fit(aim: CameraAim): void {
    const { fitWholeMap } = aim;
    const scene = this.getScene();

    if (this.isDestroyed() || !scene) {
      return;
    }
    const cw = this.container.clientWidth;
    const ch = this.container.clientHeight;
    if (cw === 0 || ch === 0) {
      return;
    }
    this.viewport.width = cw;
    this.viewport.height = ch;
    this.renderer.resize(cw, ch);
    scene.scale.set(
      fitWholeMap
        ? computeMapViewportFit(
            this.mapSize.width,
            this.mapSize.height,
            this.viewport
          ).scale
        : 1
    );
    this.snap(aim);
  }
}
