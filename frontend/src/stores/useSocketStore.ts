/** Global Zustand store managing authenticated chat and game Socket.IO connections. */

import { create } from 'zustand';
import { chatSocket, gameSocket } from '@/lib/socket';
import { notifySessionChannel, onSessionChannel } from '@/lib/sessionChannel';
import type { Socket } from 'socket.io-client';

type SocketUnauthorizedHandler = () => void;
let socketUnauthorizedHandler: SocketUnauthorizedHandler | null = null;

/** Registers a callback invoked when a socket fails to authenticate. */
export function setSocketUnauthorizedHandler(
  handler: SocketUnauthorizedHandler | null
): void {
  socketUnauthorizedHandler = handler;
}

interface SocketState {
  isConnected: boolean;
  sessionReplaced: boolean;
  socket: Socket;
  connect: () => void;
  disconnect: () => void;
  reset: () => void;
}

export const useSocketStore = create<SocketState>((set, get) => {
  chatSocket.on('connect', () => {
    set({ isConnected: true });
    notifySessionChannel('resumed');
  });

  // Same-browser tabs stay in sync on recovery (reload) and logout (clear state).
  onSessionChannel(
    (event) => {
      if (event === 'resumed' && get().sessionReplaced) {
        window.location.reload();
      } else if (event === 'logged-out') {
        get().reset();
      }
    },
    { includeLocal: true }
  );

  chatSocket.on('disconnect', () => {
    set({ isConnected: false });
  });

  chatSocket.on('connect_error', (err) => {
    set({ isConnected: false });
    if (err?.message === 'Unauthorized') {
      socketUnauthorizedHandler?.();
    }
  });

  gameSocket.on('connect_error', (err) => {
    if (err?.message === 'Unauthorized') {
      socketUnauthorizedHandler?.();
    }
  });

  chatSocket.on('session:replaced', () => {
    set({ sessionReplaced: true, isConnected: false });
  });

  gameSocket.on('session:replaced', () => {
    set({ sessionReplaced: true });
  });

  return {
    isConnected: chatSocket.connected,
    sessionReplaced: false,
    socket: chatSocket,

    connect: () => {
      if (get().sessionReplaced) {
        return;
      }

      if (!chatSocket.connected) {
        chatSocket.connect();
      }

      // The /game gateway runs on a separate socket (autoConnect: false), so connect it explicitly.
      if (!gameSocket.connected) {
        gameSocket.connect();
      }
    },

    disconnect: () => {
      if (chatSocket.connected) {
        chatSocket.disconnect();
      }

      if (gameSocket.connected) {
        gameSocket.disconnect();
      }
    },

    reset: () => {
      // Disconnect unconditionally (even while a reconnection attempt is in
      // progress) so Socket.IO stops retrying with a missing/expired cookie.
      chatSocket.disconnect();
      gameSocket.disconnect();
      set({ isConnected: false, sessionReplaced: false });
    },
  };
});
