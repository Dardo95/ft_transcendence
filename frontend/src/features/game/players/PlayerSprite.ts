import type { GamePlayerSnapshot } from '@transcendence/shared';
import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';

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
  type PlayerTextureSet,
} from './types';

const LABEL_GAP = 4;
const PLATE_PADDING_X = 6;
const PLATE_PADDING_Y = 3;
const PLATE_RADIUS = 4;
const DEAD_ALPHA = 0.35;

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
  private readonly nameTag: Text;
  private readonly textures: PlayerTextureSet;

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

    this.nameTag = new Text({
      text: getPlayerLabel(player),
      style: {
        fontFamily: 'monospace',
        fontSize: 12,
        fontWeight: 'bold',
        fill: 0xf8fafc,
      },
    });
    this.nameTag.anchor.set(0.5, 1);

    this.nameGroup.addChild(this.namePlate, this.nameTag);

    // Focus highlight: a soft ring in the player's assigned color so
    // they can spot themselves when the camera is zoomed in.
    this.highlightRing
      .circle(0, 0, TILE_SIZE * 0.58)
      .stroke({ color: PLAYER_COLOR_HEX[color], width: 3, alpha: 0.95 });
    this.highlightRing.visible = false;

    // `nameGroup` no se añade aquí: `PlayerLayer` lo monta en la
    // capa de placas al crear el sprite.
    this.addChild(this.highlightRing, this.body);

    this.layoutNameTag();
    this.setPlayer(player);
  }

  setPlayer(player: GamePlayerSnapshot): void {
    const targetX = player.position.x * TILE_SIZE;
    const targetY = player.position.y * TILE_SIZE;

    const label = getPlayerLabel(player);

    if (label !== this.lastLabel) {
      this.lastLabel = label;
      this.nameTag.text = label;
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
  }

  private currentTexture(): Texture {
    const preferred = this.textures[this.direction];

    if (preferred) {
      return preferred;
    }

    for (const direction of PLAYER_DIRECTIONS) {
      const texture = this.textures[direction];

      if (texture) {
        return texture;
      }
    }

    return Texture.EMPTY;
  }

  private applyTexture(): void {
    this.body.texture = this.currentTexture();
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
