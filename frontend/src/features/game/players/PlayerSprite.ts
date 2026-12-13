import type { GamePlayerSnapshot } from '@transcendence/shared';
import {
  Container,
  Graphics,
  Sprite,
  Texture,
  type DestroyOptions,
} from 'pixi.js';

import {
  PLAYER_SHADOW_OFFSET_Y_RATIO,
  WALK_FRAME_MS,
  idleShadowAlpha,
  idleShadowScaleX,
  itemPhase,
  walkFrameIndex,
  walkShadowAlpha,
  walkShadowScaleX,
} from '../animation/motion';
import { createFloorShadow } from '../animation/shadowShape';
import { TILE_SIZE } from '../map/TileMap';
import { entityDepth } from '../pixi/depth';
import {
  exceedsSnapDistance,
  segmentDuration,
  segmentPosition,
} from './interpolation';
import {
  DEFAULT_PLAYER_DIRECTION,
  directionFromDelta,
  getPlayerLabel,
  PLAYER_COLOR_HEX,
  PLAYER_DIRECTIONS,
  type PlayerColor,
  type PlayerDirection,
  type PlayerFrames,
  type PlayerTextureSet,
} from './types';

const LABEL_GAP = 4;
const PLATE_PADDING_X = 6;
const PLATE_PADDING_Y = 3;
const PLATE_RADIUS = 4;
const DEAD_ALPHA = 0.35;
/** Vistas laterales: solo zancadas, el torso del arte se mueve. */
const LEGS_ONLY_DIRECTIONS: readonly PlayerDirection[] = ['LEFT', 'RIGHT'];
/** Margen de gracia antes de volver a idle tras detenerse (evita parpadeos). */
const IDLE_GRACE_MS = 100;

const NAME_TAG_FONT_SIZE = 12;
const NAME_TAG_SUPERSAMPLE = 2;
const NAME_TAG_PAD_X = 2;
const NAME_TAG_PAD_Y = 1;

interface NameTagTexture {
  texture: Texture;
  width: number;
  height: number;
  /** true si la textura es propia y debe destruirse al regenerar. */
  owned: boolean;
}

/**
 * Textura del nombre dibujada en un canvas propio, subida completa
 * a la GPU como elemento DOM.
 */
function createNameTagTexture(label: string): NameTagTexture {
  const fallbackWidth =
    Math.ceil(label.length * NAME_TAG_FONT_SIZE * 0.6) + NAME_TAG_PAD_X * 2;
  const fallbackHeight = NAME_TAG_FONT_SIZE + NAME_TAG_PAD_Y * 2;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) {
    return {
      texture: Texture.EMPTY,
      width: fallbackWidth,
      height: fallbackHeight,
      owned: false,
    };
  }

  const font = `700 ${NAME_TAG_FONT_SIZE}px monospace`;

  context.font = font;

  const metrics = context.measureText(label);
  const ascent = metrics.actualBoundingBoxAscent || NAME_TAG_FONT_SIZE;
  const descent = metrics.actualBoundingBoxDescent || 0;
  const width = Math.ceil(metrics.width) + NAME_TAG_PAD_X * 2;
  const height = Math.ceil(ascent + descent) + NAME_TAG_PAD_Y * 2;

  canvas.width = Math.ceil(width * NAME_TAG_SUPERSAMPLE);
  canvas.height = Math.ceil(height * NAME_TAG_SUPERSAMPLE);

  context.setTransform(NAME_TAG_SUPERSAMPLE, 0, 0, NAME_TAG_SUPERSAMPLE, 0, 0);
  context.font = font;
  context.fillStyle = '#f8fafc';
  context.fillText(label, NAME_TAG_PAD_X, NAME_TAG_PAD_Y + ascent);

  const texture = Texture.from(canvas);

  texture.source.scaleMode = 'linear';
  texture.source.autoGenerateMipmaps = false;

  return { texture, width, height, owned: true };
}

export class PlayerSprite extends Container {
  readonly playerId: string;

  private readonly body: Sprite;
  private readonly highlightRing = new Graphics();
  /**
   * Placa de nombre. Vive en la `labelLayer` de la escena (la
   * monta `PlayerLayer`), no como hijo del sprite, para quedar
   * por encima de cajas y muros; el sprite sincroniza aquí
   * posición, alfa y orden en cada actualización.
   */
  readonly nameGroup = new Container();
  private readonly namePlate = new Graphics();
  private readonly nameTag: Sprite;
  private ownedNameTagTexture: Texture | null;
  private readonly textures: PlayerTextureSet;
  /**
   * Sombra de suelo bajo los pies: geometría estática dibujada
   * una vez; por frame solo cambian `scale` y `alpha`.
   */
  private readonly shadow: Graphics;
  /** Desfase propio para que las sombras no respiren al unísono. */
  private readonly shadowPhase: number;
  private walkFrame = 0;
  private walkElapsedMs = 0;
  private idleElapsedMs = IDLE_GRACE_MS;

  private direction: PlayerDirection = DEFAULT_PLAYER_DIRECTION;

  // Par de snapshots en reproducción con retardo: se muestra
  // `prev*` avanzando linealmente hacia `curr*` desde la
  // llegada de este último. Anclar a las posiciones del
  // servidor (y no a donde esté el sprite) mantiene la
  // velocidad constante en tiempo real y evita el patrón de
  // frames lentos/rápidos que se veía como tirones.
  private prevX = 0;
  private prevY = 0;
  private currX = 0;
  private currY = 0;
  // Instante de escena en que llegó cada uno del par.
  private prevArrivalMs = 0;
  private currArrivalMs = 0;
  private sceneMs = 0;
  private renderedX = 0;
  private renderedY = 0;
  private hasPosition = false;
  // Última etiqueta pintada en la placa: si no cambia, no se
  // redibuja el Graphics (se haría en cada snapshot, 20 Hz).
  private lastLabel = '';

  constructor(
    player: GamePlayerSnapshot,
    textures: PlayerTextureSet,
    color: PlayerColor
  ) {
    super();

    this.playerId = player.id;
    this.textures = textures;

    this.body = new Sprite(this.currentTexture());
    this.body.anchor.set(0.5);
    this.body.width = TILE_SIZE;
    this.body.height = TILE_SIZE;
    this.body.roundPixels = true;

    const nameTagTexture = createNameTagTexture(getPlayerLabel(player));

    this.ownedNameTagTexture = nameTagTexture.owned
      ? nameTagTexture.texture
      : null;
    this.nameTag = new Sprite(nameTagTexture.texture);
    this.nameTag.width = nameTagTexture.width;
    this.nameTag.height = nameTagTexture.height;
    this.nameTag.anchor.set(0.5, 1);

    this.nameGroup.addChild(this.namePlate, this.nameTag);

    // Focus highlight: a soft ring in the player's assigned color so
    // they can spot themselves when the camera is zoomed in.
    this.highlightRing
      .circle(0, 0, TILE_SIZE * 0.58)
      .stroke({ color: PLAYER_COLOR_HEX[color], width: 3, alpha: 0.95 });
    this.highlightRing.visible = false;

    // Sombra pegada a los pies (offset de jugadores, no el del
    // lobby) y fase por id para que no pulsen todas juntas.
    this.shadow = createFloorShadow(PLAYER_SHADOW_OFFSET_Y_RATIO);
    this.shadowPhase = itemPhase(player.id.charCodeAt(0) || 0);

    // `nameGroup` no se añade aquí: `PlayerLayer` lo monta en la
    // capa de placas al crear el sprite. La sombra va la primera
    // del contenedor: se dibuja bajo el cuerpo con su mismo
    // zIndex (el Y-sort de la escena no cambia).
    this.addChild(this.shadow, this.highlightRing, this.body);

    this.layoutNameTag();
    this.setPlayer(player);
  }

  setPlayer(player: GamePlayerSnapshot): void {
    const targetX = player.position.x * TILE_SIZE;
    const targetY = player.position.y * TILE_SIZE;

    const label = getPlayerLabel(player);

    if (label !== this.lastLabel) {
      this.lastLabel = label;
      this.refreshNameTag(label);
      this.layoutNameTag();
    }

    this.alpha = player.alive ? 1 : DEAD_ALPHA;
    this.zIndex = entityDepth(targetY);
    this.syncNameGroup();

    const shouldSnap =
      !this.hasPosition ||
      exceedsSnapDistance(this.renderedX, this.renderedY, targetX, targetY);

    if (!shouldSnap && this.hasPosition) {
      const direction = directionFromDelta(
        targetX - this.currX,
        targetY - this.currY
      );

      if (direction !== null) {
        this.direction = direction;
      }
    }

    if (shouldSnap) {
      this.snapTo(targetX, targetY);
      return;
    }

    // El par se desplaza: el snapshot vigente pasa a `prev*`
    // y el nuevo ocupa `curr*`. La reproducción arranca en la
    // llegada (edad 0 → posición `prev*`), un snapshot por
    // detrás, lo que deja el retraso constante y la velocidad
    // exactamente la del servidor.
    this.prevX = this.currX;
    this.prevY = this.currY;
    this.prevArrivalMs = this.currArrivalMs;
    this.currX = targetX;
    this.currY = targetY;
    this.currArrivalMs = this.sceneMs;

    this.applyTexture();
  }

  setLabelsVisible(visible: boolean): void {
    this.nameGroup.visible = visible;
  }

  /** Toggles the ring that marks the local player on the board. */
  setHighlighted(highlighted: boolean): void {
    this.highlightRing.visible = highlighted;
  }

  update(deltaMs: number): void {
    if (!this.hasPosition) {
      return;
    }

    this.sceneMs += deltaMs;

    // Edad desde la llegada de `curr*`: alcanza la duración
    // (intervalo medido) justo cuando debe llegar el siguiente
    // snapshot; si este tarda, el sprite espera en `curr*`
    // (`segmentPosition` acota la edad a la duración).
    const age = this.sceneMs - this.currArrivalMs;
    const duration = segmentDuration(this.currArrivalMs - this.prevArrivalMs);

    this.renderedX = segmentPosition(this.prevX, this.currX, age, duration);
    this.renderedY = segmentPosition(this.prevY, this.currY, age, duration);

    this.position.set(Math.round(this.renderedX), Math.round(this.renderedY));
    this.zIndex = entityDepth(this.renderedY);
    this.syncNameGroup();

    this.animateBody(deltaMs);
    this.animateShadow();
  }

  /**
   * Primer set de frames disponible: el de la dirección actual
   * o, si falta, el de cualquier otra (último recurso).
   */
  private currentFrames(): PlayerFrames | undefined {
    const preferred = this.textures[this.direction];

    if (preferred) {
      return preferred;
    }

    for (const direction of PLAYER_DIRECTIONS) {
      const frames = this.textures[direction];

      if (frames) {
        return frames;
      }
    }

    return undefined;
  }

  private currentTexture(): Texture {
    const frames = this.currentFrames();

    if (!frames) {
      return Texture.EMPTY;
    }

    const walk = frames.walk;

    // Caminando: front/back recorren las tres poses; las vistas
    // laterales solo alternan las zancadas (torso quieto). Sin
    // frames disponibles, se queda en la pose de reposo.
    if (this.isVisuallyMoving() && walk.length > 0) {
      const cycle = LEGS_ONLY_DIRECTIONS.includes(this.direction)
        ? 'legs'
        : 'full';

      return walk[walkFrameIndex(this.walkFrame, walk.length, cycle)];
    }

    return frames.idle;
  }

  private applyTexture(): void {
    const texture = this.currentTexture();

    // Guarda contra el reasignado en cada tick: `update` llama
    // aquí mientras camina y el caso habitual es no cambiar.
    if (this.body.texture !== texture) {
      this.body.texture = texture;
    }
  }

  /** true mientras queda tramo `prev* → curr*` por recorrer. */
  private isMoving(): boolean {
    return this.prevX !== this.currX || this.prevY !== this.currY;
  }

  /** true mientras se mueve o sigue dentro del margen de gracia antes de idle. */
  private isVisuallyMoving(): boolean {
    return this.isMoving() || this.idleElapsedMs < IDLE_GRACE_MS;
  }

  /**
   * Avanza el ciclo de caminar mientras hay movimiento (un frame
   * cada `WALK_FRAME_MS`), conserva la fase durante `IDLE_GRACE_MS`
   * en micro-pausas y vuelve a reposo al agotarse el margen.
   */
  private animateBody(deltaMs: number): void {
    if (this.isMoving()) {
      this.idleElapsedMs = 0;
      this.walkElapsedMs += deltaMs;

      while (this.walkElapsedMs >= WALK_FRAME_MS) {
        this.walkElapsedMs -= WALK_FRAME_MS;
        this.walkFrame += 1;
      }
    } else if (this.idleElapsedMs < IDLE_GRACE_MS) {
      this.idleElapsedMs += deltaMs;

      if (this.idleElapsedMs >= IDLE_GRACE_MS) {
        this.walkElapsedMs = 0;
        this.walkFrame = 0;
      }
    } else {
      this.walkElapsedMs = 0;
      this.walkFrame = 0;
    }

    this.applyTexture();
  }

  /**
   * Sombra en fase con los pasos al caminar y con respiración
   * muy sutil en reposo. Solo `scale.x` y `alpha`: ni la
   * posición del cuerpo ni la hitbox visual se tocan.
   */
  private animateShadow(): void {
    const elapsedMs = this.sceneMs + this.shadowPhase;

    if (this.isVisuallyMoving()) {
      this.shadow.scale.x = walkShadowScaleX(elapsedMs);
      this.shadow.alpha = walkShadowAlpha(elapsedMs);
    } else {
      this.shadow.scale.x = idleShadowScaleX(elapsedMs);
      this.shadow.alpha = idleShadowAlpha(elapsedMs);
    }
  }

  /** Regenera la textura canvas del nombre y libera la anterior. */
  private refreshNameTag(label: string): void {
    const next = createNameTagTexture(label);

    this.nameTag.texture = next.texture;
    this.nameTag.width = next.width;
    this.nameTag.height = next.height;

    const owned = this.ownedNameTagTexture;

    this.ownedNameTagTexture = next.owned ? next.texture : null;
    owned?.destroy(true);
  }

  override destroy(options?: DestroyOptions): void {
    this.ownedNameTagTexture?.destroy(true);
    this.ownedNameTagTexture = null;
    super.destroy(options);
  }

  private layoutNameTag(): void {
    const textWidth = Math.ceil(this.nameTag.width);
    const textHeight = Math.ceil(this.nameTag.height);
    const plateWidth = textWidth + PLATE_PADDING_X * 2;
    const plateHeight = textHeight + PLATE_PADDING_Y * 2;
    const plateBottom = -TILE_SIZE / 2 - LABEL_GAP;

    this.nameTag.position.set(0, plateBottom - PLATE_PADDING_Y);

    this.namePlate
      .clear()
      .roundRect(
        -plateWidth / 2,
        plateBottom - plateHeight,
        plateWidth,
        plateHeight,
        PLATE_RADIUS
      )
      .fill({ color: 0x0f1026, alpha: 0.85 })
      .stroke({ color: 0xffffff, alpha: 0.15, width: 1 });
  }

  private snapTo(x: number, y: number): void {
    // Par con origen y destino iguales: posición exacta y
    // reproducción detenida en el destino.
    this.prevX = x;
    this.prevY = y;
    this.currX = x;
    this.currY = y;
    this.prevArrivalMs = this.sceneMs;
    this.currArrivalMs = this.sceneMs;
    this.renderedX = x;
    this.renderedY = y;
    this.hasPosition = true;
    this.idleElapsedMs = IDLE_GRACE_MS;
    this.walkElapsedMs = 0;
    this.walkFrame = 0;

    this.position.set(Math.round(x), Math.round(y));
    this.zIndex = entityDepth(this.renderedY);
    this.syncNameGroup();

    this.applyTexture();
  }

  /**
   * La placa vive fuera del sprite (`labelLayer`): copiar su
   * transformación la mantiene pegada al cuerpo, muerta incluida.
   */
  private syncNameGroup(): void {
    this.nameGroup.position.set(this.x, this.y);
    this.nameGroup.zIndex = this.zIndex;
    this.nameGroup.alpha = this.alpha;
  }
}
