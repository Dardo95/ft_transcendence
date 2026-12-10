import { CHAT_LIMITS } from '@transcendence/shared';
import { describe, expect, it } from 'vitest';

import {
  readChatSendExceptionMessage,
  resolveChatErrorKey,
} from './chatErrorMessage';

describe('readChatSendExceptionMessage', () => {
  it('reads the message from a chat:send socket exception', () => {
    expect(
      readChatSendExceptionMessage({
        status: 'error',
        event: 'chat:send',
        message: 'You are sending messages too fast',
      })
    ).toBe('You are sending messages too fast');
  });

  it('ignores exceptions belonging to other events or invalid payloads', () => {
    expect(
      readChatSendExceptionMessage({
        status: 'error',
        event: 'lobby:invite',
        message: 'User not found',
      })
    ).toBeNull();
    expect(readChatSendExceptionMessage(null)).toBeNull();
    expect(readChatSendExceptionMessage('boom')).toBeNull();
  });

  it('returns an empty string when a chat:send exception omits message', () => {
    expect(
      readChatSendExceptionMessage({
        status: 'error',
        event: 'chat:send',
      })
    ).toBe('');
  });
});

describe('resolveChatErrorKey', () => {
  it('maps invalid message length errors to the localized key', () => {
    expect(
      resolveChatErrorKey(
        `Message must contain between 1 and ${CHAT_LIMITS.maxMessageLength} characters`
      )
    ).toBe('app.lobby.chatErrorInvalidMessage');
  });

  it('maps rate limit errors to the localized key', () => {
    expect(resolveChatErrorKey('You are sending messages too fast')).toBe(
      'app.lobby.chatErrorRateLimit'
    );
  });

  it('falls back to the generic chat error key for unknown messages', () => {
    expect(resolveChatErrorKey('Internal server error')).toBe(
      'app.lobby.chatErrorGeneric'
    );
    expect(resolveChatErrorKey('')).toBe('app.lobby.chatErrorGeneric');
  });
});
