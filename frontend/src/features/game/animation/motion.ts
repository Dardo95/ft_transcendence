/**
 * Criterios de animación compartidos entre el canvas (Pixi) y el
 * lobby (CSS). `HOP_KEYFRAMES` replica `lobby-char-hop` y
 * `lobby-char-shadow-pulse` de `index.css`; `motion.spec.ts`
 * verifica que ambos sigan coincidiendo.
 *
 * Funciones puras: primitivos → primitivos, sin pixi y sin
 * alocaciones por frame.
 */

/** Duración del ciclo, igual al `2.2s` de las animaciones del lobby. */
export const HOP_DURATION_MS = 2200;

export interface HopKeyframe {
  /** Porcentaje del ciclo (0..100), como en el CSS. */
  readonly atPercent: number;
  /** Desplazamiento vertical en px (negativo = hacia arriba). */
  readonly offsetPx: number;
  /** Escala horizontal de la sombra (1 = reposo). */
  readonly shadowScaleX: number;
  /** Alfa de la sombra (0.95 en reposo). */
  readonly shadowAlpha: number;
}

/**
 * Keyframes de `lobby-char-hop` + `lobby-char-shadow-pulse`:
 * doble salto (pico en 14%, rebote chico en 36%) con la sombra
 * síncrona, más angosta y más tenue en cada pico.
 */
export const HOP_KEYFRAMES: readonly HopKeyframe[] = [
  { atPercent: 0, offsetPx: 0, shadowScaleX: 1, shadowAlpha: 0.95 },
  { atPercent: 14, offsetPx: -8, shadowScaleX: 0.68, shadowAlpha: 0.45 },
  { atPercent: 28, offsetPx: 0, shadowScaleX: 1, shadowAlpha: 0.95 },
  { atPercent: 36, offsetPx: -3, shadowScaleX: 0.86, shadowAlpha: 0.72 },
  { atPercent: 45, offsetPx: 0, shadowScaleX: 1, shadowAlpha: 0.95 },
  { atPercent: 100, offsetPx: 0, shadowScaleX: 1, shadowAlpha: 0.95 },
];

/**
 * Elipse de suelo: mismas proporciones que el shadow del lobby
 * (char de 64 px = TILE_SIZE, `inset-x-1.5`, `h-3`, `bottom-0`).
 */
export const SHADOW_OFFSET_Y_RATIO = 0.5625;
export const SHADOW_RX_RATIO = 0.40625;
export const SHADOW_RY_RATIO = 0.09375;
<<<<<<< HEAD
export const SHADOW_COLOR = 0x1c53ca;
=======
export const SHADOW_COLOR = 0x1C53CA;
>>>>>>> 9639722d291659e4ecf0e63563efcd8aaea15107
/** Aproximación del radial-gradient del lobby (radio y alfa). */
export const SHADOW_RING_RADII: readonly number[] = [1, 0.7, 0.45];
export const SHADOW_RING_ALPHAS: readonly number[] = [0.25, 0.5, 0.85];

/**
 * Opacidad de las sombras de los power-ups contra la curva del
 * lobby: 1 = idéntica al CSS, 0.5 = media. Un solo número para
 * bajar o subir todas las sombras de golpe.
 */
export const SHADOW_ALPHA_SCALE = 0.25;

const CHANNEL_OFFSET = 0;
const CHANNEL_SCALE_X = 1;
const CHANNEL_ALPHA = 2;

/** Resto siempre no negativo (fase + tiempo creciente). */
function positiveMod(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

function keyframeValue(keyframe: HopKeyframe, channel: number): number {
  if (channel === CHANNEL_OFFSET) {
    return keyframe.offsetPx;
  }

  if (channel === CHANNEL_SCALE_X) {
    return keyframe.shadowScaleX;
  }

  return keyframe.shadowAlpha;
}

/** Muestrea un canal de la curva del lobby en el instante dado. */
function sampleHop(
  phaseMs: number,
  elapsedMs: number,
  channel: number
): number {
  const localMs = positiveMod(phaseMs + elapsedMs, HOP_DURATION_MS);
  const percent = (localMs / HOP_DURATION_MS) * 100;

  let from = HOP_KEYFRAMES[0];
  let to = HOP_KEYFRAMES[HOP_KEYFRAMES.length - 1];

  for (let i = 1; i < HOP_KEYFRAMES.length; i++) {
    const keyframe = HOP_KEYFRAMES[i];

    if (percent <= keyframe.atPercent) {
      to = keyframe;
      break;
    }

    from = keyframe;
  }

  const span = to.atPercent - from.atPercent;

  if (span <= 0) {
    return keyframeValue(from, channel);
  }

  const progress = easeInOut((percent - from.atPercent) / span);
  const start = keyframeValue(from, channel);
  const end = keyframeValue(to, channel);

  return start + (end - start) * progress;
}

/**
 * `ease-in-out` del CSS: cubic-bezier(0.42, 0, 0.58, 1). Newton
 * sobre x(s) para recuperar el parámetro y evaluar y(s).
 */
function easeInOut(t: number): number {
  const clamped = t <= 0 ? 0 : t >= 1 ? 1 : t;
  let parameter = clamped;

  for (let i = 0; i < 6; i++) {
    const error = bezierAxis(0.42, 0.58, parameter) - clamped;

    if (error < 1e-5 && error > -1e-5) {
      break;
    }

    const slope = bezierSlope(0.42, 0.58, parameter);

    if (slope < 1e-6 && slope > -1e-6) {
      break;
    }

    parameter -= error / slope;
  }

  const bounded = parameter < 0 ? 0 : parameter > 1 ? 1 : parameter;

  return bezierAxis(0, 1, bounded);
}

/** B(t) de la bezier con extremos 0 y 1 (p1 = `start`, p2 = `end`). */
function bezierAxis(start: number, end: number, t: number): number {
  const u = 1 - t;

  return 3 * u * u * t * start + 3 * u * t * t * end + t * t * t;
}

/** B'(t) de la misma bezier, para Newton. */
function bezierSlope(start: number, end: number, t: number): number {
  const u = 1 - t;

  return 3 * u * u * start + 6 * u * t * (end - start) + 3 * t * t * (1 - end);
}

/** Desplazamiento vertical del salto en px para la fase dada. */
export function hopOffset(phaseMs: number, elapsedMs: number): number {
  return sampleHop(phaseMs, elapsedMs, CHANNEL_OFFSET);
}

/** Escala horizontal de la sombra, síncrona con el salto. */
export function hopShadowScale(phaseMs: number, elapsedMs: number): number {
  return sampleHop(phaseMs, elapsedMs, CHANNEL_SCALE_X);
}

/** Alfa de la sombra, síncrona con el salto. */
export function hopShadowAlpha(phaseMs: number, elapsedMs: number): number {
  return sampleHop(phaseMs, elapsedMs, CHANNEL_ALPHA);
}

/** Alfa de la sombra de un power-up: curva del lobby × opacidad. */
export function powerUpShadowAlpha(phaseMs: number, elapsedMs: number): number {
  return hopShadowAlpha(phaseMs, elapsedMs) * SHADOW_ALPHA_SCALE;
}

/**
 * Fase en ms del ítem `index`: reparto dorado para que los ítems
 * no salten todos juntos.
 */
export function itemPhase(index: number): number {
  const fraction = index * 0.6180339887498949;

  return (fraction - Math.floor(fraction)) * HOP_DURATION_MS;
}
