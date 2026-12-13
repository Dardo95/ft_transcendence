/**
 * Keyboard input controller tracking held movement directions in priority order
 * and bomb placement without stealing focus from editable inputs.
 */

import type {
  MovementDirection,
  MovementPriorityInput,
} from '@transcendence/shared';

export type DirectionKey = MovementDirection;

const KEY_TO_DIRECTION: Record<string, DirectionKey> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
};

const BOMB_KEYS = new Set([' ', 'Spacebar']);

const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  ' ',
  'Spacebar',
]);

const STOPPED: MovementPriorityInput = [];

export interface KeyboardHandlers {
  /** Held directions ordered from highest to lowest priority. */
  onMovement: (movement: MovementPriorityInput) => void;
  onPlaceBomb: () => void;
}

function normalizeKey(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key;
}

function getPressedKeyId(event: KeyboardEvent): string {
  // `code` distinguishes physical keys mapped to the same direction (e.g. W and ArrowUp);
  // fall back to `key` when `code` is unavailable.
  return event.code || event.key;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;

  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * Captures keyboard input for gameplay, preventing arrow/space page scroll,
 * ignoring key repeats, ordering held directions by recency, ignoring editable
 * fields, and clearing state on window blur.
 */
export class KeyboardController {
  private readonly pressedKeys = new Map<string, DirectionKey>();
  private readonly handlers: KeyboardHandlers;
  private attached = false;

  constructor(handlers: KeyboardHandlers) {
    this.handlers = handlers;
  }

  attach(): void {
    if (this.attached) {
      return;
    }

    this.attached = true;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  destroy(): void {
    if (!this.attached) {
      return;
    }

    this.attached = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.pressedKeys.clear();
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (isEditableTarget(event.target)) {
      return;
    }

    if (PREVENT_DEFAULT_KEYS.has(event.key)) {
      event.preventDefault();
    }

    // Ignore key repeats so holding a key does not re-emit events.
    if (event.repeat) {
      return;
    }

    if (BOMB_KEYS.has(event.key)) {
      this.handlers.onPlaceBomb();
      return;
    }

    const direction = KEY_TO_DIRECTION[normalizeKey(event.key)];

    if (!direction) {
      return;
    }

    const keyId = getPressedKeyId(event);

    // Map preserves insertion order; re-inserting promotes this key to most recent.
    this.pressedKeys.delete(keyId);
    this.pressedKeys.set(keyId, direction);
    this.emitMovement();
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    if (isEditableTarget(event.target)) {
      return;
    }

    const keyId = getPressedKeyId(event);

    if (this.pressedKeys.delete(keyId)) {
      this.emitMovement();
    }
  };

  private readonly handleBlur = (): void => {
    if (this.pressedKeys.size === 0) {
      return;
    }

    this.pressedKeys.clear();
    this.handlers.onMovement(STOPPED);
  };

  private emitMovement(): void {
    const priorities: DirectionKey[] = [];
    const seen = new Set<DirectionKey>();
    const pressedDirections = [...this.pressedKeys.values()].reverse();

    for (const direction of pressedDirections) {
      if (!seen.has(direction)) {
        seen.add(direction);
        priorities.push(direction);
      }
    }

    this.handlers.onMovement(priorities);
  }
}
