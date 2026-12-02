import { create } from 'zustand';
import { chatSocket, gameSocket } from '@/lib/socket';
import type { Socket } from 'socket.io-client';

interface SocketState {
  isConnected: boolean;
  sessionReplaced: boolean;
  socket: Socket;
  connect: () => void;
  disconnect: () => void;
}

// Tabs of one browser share the session: when one of them connects, the
// others that were replaced by another browser recover too.
const SESSION_CHANNEL = 'transcendence:session';
const SESSION_RESUMED = 'resumed';

const sessionChannel =
  typeof BroadcastChannel === 'undefined'
    ? null
    : new BroadcastChannel(SESSION_CHANNEL);

export const useSocketStore = create<SocketState>((set, get) => {
  chatSocket.on('connect', () => {
    set({ isConnected: true });
    sessionChannel?.postMessage(SESSION_RESUMED);
  });

  // Same action as the overlay's "Recover session" button.
  sessionChannel?.addEventListener('message', (event: MessageEvent) => {
    if (event.data === SESSION_RESUMED && get().sessionReplaced) {
      window.location.reload();
    }
  });

  chatSocket.on('disconnect', () => {
    set({ isConnected: false });
  });

  chatSocket.on('connect_error', () => {
    set({ isConnected: false });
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

      // El gateway /game vive en un socket aparte: sin esto
      // nadie lo conecta nunca (autoConnect: false).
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
  };
});
