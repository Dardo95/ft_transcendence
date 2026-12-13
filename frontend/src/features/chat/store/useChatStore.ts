/** Zustand store for global chat messages, system notices, and socket send errors. */
import { create } from 'zustand';
import { CHAT_LIMITS } from '@transcendence/shared';
import { chatSocket } from '@/lib/socket';
import type { TranslationKey } from '@/locales/translations';
import {
  readChatSendExceptionMessage,
  resolveChatErrorKey,
} from '../utils/chatErrorMessage';

export type ChatSystemEvent = 'user_joined' | 'user_left';

export interface ChatMessage {
  id: string;
  senderId?: number;
  sender: string;
  avatarUrl?: string | null;
  text: string;
  timestamp: string;
  systemEvent?: ChatSystemEvent;
  targetUsername?: string;
}

interface ChatSystemNotice {
  id: string;
  type: ChatSystemEvent;
  username: string;
  timestamp: string;
}

interface ChatState {
  messages: ChatMessage[];
  errorKey: TranslationKey | null;
  errorId: number;
  sendMessage: (text: string) => void;
  initChatListeners: () => () => void;
  clearMessages: () => void;
  clearError: () => void;
}

/** Global chat state and `chatSocket` event bindings. */
export const useChatStore = create<ChatState>((set) => ({
  messages: [],
  errorKey: null,
  errorId: 0,

  clearMessages: () => set({ messages: [], errorKey: null }),

  clearError: () => set({ errorKey: null }),

  sendMessage: (text) => {
    const cleanText = text.trim();

    if (
      !cleanText ||
      cleanText.length > CHAT_LIMITS.maxMessageLength ||
      !chatSocket.connected
    ) {
      return;
    }

    chatSocket.emit('chat:send', {
      text: cleanText,
    });
  },

  initChatListeners: () => {
    const handleIncoming = (msg: ChatMessage) => {
      set((state) => ({
        messages: [...state.messages, msg],
      }));
    };

    const handleSystemNotice = (notice: ChatSystemNotice) => {
      set((state) => ({
        messages: [
          ...state.messages,
          {
            id: notice.id,
            sender: 'System',
            text: '',
            timestamp: notice.timestamp,
            systemEvent: notice.type,
            targetUsername: notice.username,
          },
        ],
      }));
    };

    const handleException = (payload: unknown) => {
      const message = readChatSendExceptionMessage(payload);
      if (message === null) {
        return;
      }

      set((state) => ({
        errorKey: resolveChatErrorKey(message),
        errorId: state.errorId + 1,
      }));
    };

    chatSocket.on('chat:message', handleIncoming);
    chatSocket.on('chat:system', handleSystemNotice);
    chatSocket.on('exception', handleException);

    return () => {
      chatSocket.off('chat:message', handleIncoming);
      chatSocket.off('chat:system', handleSystemNotice);
      chatSocket.off('exception', handleException);
    };
  },
}));
