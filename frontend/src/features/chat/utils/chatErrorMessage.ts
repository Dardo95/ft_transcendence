/** Maps `chat:send` WebSocket exception payloads to localized translation keys. */
import { CHAT_LIMITS } from '@transcendence/shared';
import type { TranslationKey } from '@/locales/translations';

/**
 * Payload emitted by the backend's WsExceptionsFilter on the `exception` event.
 */
export interface SocketExceptionPayload {
  status?: string;
  event?: string;
  message?: string;
}

interface ChatErrorRule {
  marker: string;
  key: TranslationKey;
}

/**
 * Order matters: the first matching marker wins. Markers are kept lowercase
 * because backend messages are compared case-insensitively.
 */
const CHAT_ERROR_RULES: ChatErrorRule[] = [
  {
    marker: `between 1 and ${CHAT_LIMITS.maxMessageLength} characters`,
    key: 'app.lobby.chatErrorInvalidMessage',
  },
  {
    marker: 'sending messages too fast',
    key: 'app.lobby.chatErrorRateLimit',
  },
];

/** Extracts a `chat:send` error message from a raw socket `exception` payload, or null if unrelated. */
export function readChatSendExceptionMessage(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) {
    return null;
  }

  const { event, message } = payload as SocketExceptionPayload;

  if (event !== 'chat:send') {
    return null;
  }

  return typeof message === 'string' ? message.trim() : '';
}

/** Translation key for a raw `chat:send` exception message. */
export function resolveChatErrorKey(message: string): TranslationKey {
  const normalized = message.trim().toLowerCase();
  const rule = CHAT_ERROR_RULES.find(({ marker }) =>
    normalized.includes(marker)
  );

  return rule?.key ?? 'app.lobby.chatErrorGeneric';
}
