/** LocalStorage-backed collapsible panel state with an in-memory fallback. */

import { useCallback, useSyncExternalStore } from 'react';

const listeners = new Map<string, Set<() => void>>();
const memoryFallback = new Map<string, boolean>();

function subscribeKey(storageKey: string, listener: () => void): () => void {
  let keyListeners = listeners.get(storageKey);
  if (!keyListeners) {
    keyListeners = new Set();
    listeners.set(storageKey, keyListeners);
  }
  keyListeners.add(listener);

  return () => {
    keyListeners.delete(listener);
    if (keyListeners.size === 0) {
      listeners.delete(storageKey);
    }
  };
}

function notifyKey(storageKey: string): void {
  listeners.get(storageKey)?.forEach((listener) => listener());
}

function readStoredFlag(storageKey: string, defaultOpen: boolean): boolean {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (stored === '1') return true;
    if (stored === '0') return false;
  } catch {
    const fallback = memoryFallback.get(storageKey);
    if (fallback !== undefined) return fallback;
  }
  return defaultOpen;
}

function writeStoredFlag(storageKey: string, open: boolean): void {
  try {
    window.localStorage.setItem(storageKey, open ? '1' : '0');
    memoryFallback.delete(storageKey);
  } catch {
    memoryFallback.set(storageKey, open);
  }
}

/**
 * Updates multiple collapsible panel states atomically and notifies all
 * subscribed panels in the current tab.
 */
export function setCollapsibleStates(entries: Record<string, boolean>): void {
  const keys = Object.keys(entries);
  for (const key of keys) {
    writeStoredFlag(key, entries[key]);
  }
  for (const key of keys) {
    notifyKey(key);
  }
}

/**
 * Persists a panel's expanded/collapsed state in localStorage, falling back
 * gracefully when storage is unavailable (private modes or restricted contexts).
 */
export function useCollapsibleState(
  storageKey: string,
  defaultOpen: boolean
): [boolean, (next: boolean | ((prev: boolean) => boolean)) => void] {
  const isOpen = useSyncExternalStore(
    (onStoreChange) => subscribeKey(storageKey, onStoreChange),
    () => readStoredFlag(storageKey, defaultOpen),
    () => defaultOpen
  );

  const setPersisted = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const current = readStoredFlag(storageKey, defaultOpen);
      const resolved = typeof next === 'function' ? next(current) : next;
      writeStoredFlag(storageKey, resolved);
      notifyKey(storageKey);
    },
    [storageKey, defaultOpen]
  );

  return [isOpen, setPersisted];
}
