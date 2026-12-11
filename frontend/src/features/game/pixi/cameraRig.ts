import type { GamePlayerSnapshot } from '@transcendence/shared';
import type { WebGLRenderer } from 'pixi.js';

import { TILE_SIZE } from '../map/TileMap';
import type { GameScene } from './GameScene';
import {
  computeMapViewportFit,
  computeSceneOffset,
  type CameraViewport,
} from './camera';

/**
 * Estado de partida que la cámara necesita para encuadrar.
 * El motor lo resuelve por llamada para que el rig no dependa
 * de sus tipos (evita el import circular engine ↔ rig).
 */
export interface CameraAim {
  /** Jugador que sigue la cámara, si sigue en la partida. */
  focused: GamePlayerSnapshot | null;
  /** Fallback: jugador local (null en espectador o sin HUD). */
  local: GamePlayerSnapshot | null;
  /** Zoom out: enmarcar el mapa completo por defecto. */
  fitWholeMap: boolean;
}

/** Estado que el motor posee y la cámara comparte por referencia. */
export interface CameraRigRefs {
  /** Contenedor del canvas (lee su tamaño). */
  container: HTMLElement;
  /** Renderer de Pixi (lo reajusta al contenedor). */
  renderer: WebGLRenderer;
  /** Posición de escena (la muta al encuadrar). */
  camera: { x: number; y: number };
  /** Tamaño del viewport en px (lo muta al ajustar). */
  viewport: CameraViewport;
  /** Tamaño del mapa en px (lo lee; lo muta el motor). */
  mapSize: { width: number; height: number };
  /** Escena montada (null hasta `ensureScene`). */
  getScene: () => GameScene | null;
  /** true tras `destroy()`: no queda nada que encuadrar. */
  isDestroyed: () => boolean;
}

/**
 * Geometría de encuadre de la partida: objetivo (jugador
 * enfocado → mapa completo → jugador local), salto sin
 * suavizado y ajuste al contenedor. El motor conserva el
 * estado y la resolución de jugadores; aquí solo se calcula
 * la posición de escena.
 */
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

  /** Posición de escena que enmarca a `aim` (`null` = sin objetivo). */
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

  /** Salta la escena al objetivo, sin suavizado. */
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

  /** Ajusta el renderer al contenedor y (re)encuadra el mapa. */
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
    // El renderer vive exactamente en el contenedor: el mapa
    // se mueve con la cámara en vez de scrollear a mano.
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
