/** Cross-tab BroadcastChannel bridge coordinating session recovery and logout. */

const SESSION_CHANNEL = 'transcendence:session';

export type SessionChannelEvent = 'resumed' | 'logged-out';

type SessionChannelHandler = (event: SessionChannelEvent) => void;

const channel =
  typeof BroadcastChannel === 'undefined'
    ? null
    : new BroadcastChannel(SESSION_CHANNEL);

const localHandlers = new Set<SessionChannelHandler>();

/** Broadcasts a session lifecycle event to other tabs and optionally local subscribers. */
export function notifySessionChannel(
  event: SessionChannelEvent,
  options?: { notifyLocal?: boolean }
): void {
  if (options?.notifyLocal) {
    for (const handler of localHandlers) {
      handler(event);
    }
  }
  channel?.postMessage(event);
}

/** Subscribes to cross-tab (and optionally same-tab) session lifecycle events. */
export function onSessionChannel(
  handler: SessionChannelHandler,
  options?: { includeLocal?: boolean }
): () => void {
  if (options?.includeLocal) {
    localHandlers.add(handler);
  }

  let removeChannelListener = () => {};
  if (channel) {
    const listener = (message: MessageEvent) => {
      if (message.data === 'resumed' || message.data === 'logged-out') {
        handler(message.data);
      }
    };
    channel.addEventListener('message', listener);
    removeChannelListener = () =>
      channel.removeEventListener('message', listener);
  }

  return () => {
    localHandlers.delete(handler);
    removeChannelListener();
  };
}
