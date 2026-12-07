import * as React from 'react';
import { CHAT_LIMITS, TIMING_DEFAULTS } from '@transcendence/shared';
import { Link } from 'react-router-dom';
import {
  MessageScrollerProvider,
  MessageScroller,
  MessageScrollerViewport,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerButton,
  useMessageScroller,
} from '@/components/ui/message-scroller';
import { Bubble, BubbleContent } from '@/components/ui/bubble';
import {
  Message,
  MessageAvatar,
  MessageContent,
} from '@/components/ui/message';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MessageSquareIcon, SendIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import defaultAvatar from '@/assets/default.jpg';

import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useSocketStore } from '@/stores/useSocketStore';
import { useChatStore } from '../store/useChatStore';
import { useLanguage } from '@/locales/useLanguage';

import { cn } from '@/lib/utils';

export function GlobalChat() {
  return (
    <MessageScrollerProvider autoScroll defaultScrollPosition="end">
      <GlobalChatInner />
    </MessageScrollerProvider>
  );
}

function GlobalChatInner() {
  const { user } = useAuthStore();
  const { isConnected } = useSocketStore();
  const { messages, errorKey, errorId, sendMessage, clearError } =
    useChatStore();
  const { scrollToEnd } = useMessageScroller();
  const [inputValue, setInputValue] = React.useState('');
  const pendingScrollToEndRef = React.useRef(false);
  const { t } = useLanguage();

  React.useEffect(() => {
    if (!pendingScrollToEndRef.current) return;
    pendingScrollToEndRef.current = false;

    const frame = window.requestAnimationFrame(() => {
      scrollToEnd({ behavior: 'smooth' });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [messages.length, scrollToEnd]);

  React.useEffect(() => {
    if (!errorKey) return;

    const timer = window.setTimeout(
      clearError,
      TIMING_DEFAULTS.chatErrorAutoDismissMs
    );

    return () => window.clearTimeout(timer);
  }, [errorKey, errorId, clearError]);

  React.useEffect(() => clearError, [clearError]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanText = inputValue.trim();

    if (
      !isConnected ||
      !cleanText ||
      cleanText.length > CHAT_LIMITS.maxMessageLength
    ) {
      return;
    }

    pendingScrollToEndRef.current = true;
    sendMessage(cleanText);
    setInputValue('');
    scrollToEnd({ behavior: 'smooth' });
  };

  return (
    <Card className="flex h-104 flex-col p-4">
      {/* Chat header */}
      <div className="border-border mb-2 flex items-center justify-between border-b pb-2">
        <h4 className={UI.text.sublabelRow}>
          <MessageSquareIcon className={UI.icon.xs} aria-hidden="true" />
          <span>{t('app.lobby.globalChat') || 'Global Chat'}</span>
        </h4>

        <span
          className={`${UI.feedback.dot} ${
            isConnected
              ? 'bg-success shadow-success/50 shadow-sm'
              : 'bg-destructive'
          }`}
          title={
            isConnected
              ? t('app.general.connected') || 'Connected to server'
              : t('app.general.disconnected') || 'Disconnected'
          }
        />
      </div>

      {/* Message scroller */}
      <div className="min-h-0 flex-1">
        <MessageScroller>
          <MessageScrollerViewport>
            <MessageScrollerContent className="flex flex-col gap-2 p-1">
              {messages.map((msg) => {
                const isMe = msg.senderId === user?.id;
                const isSystem = msg.sender === 'System';
                const profileLink = `/profile/${encodeURIComponent(
                  msg.sender
                )}`;
                const hasSender = Boolean(msg.sender);
                const systemPhrase =
                  msg.systemEvent === 'user_joined'
                    ? t('app.lobby.userConnected') || 'has connected'
                    : msg.systemEvent === 'user_left'
                      ? t('app.lobby.userDisconnected') || 'has disconnected'
                      : null;

                return (
                  <MessageScrollerItem key={msg.id} messageId={msg.id}>
                    <div className="w-full min-w-0">
                      {/* User info and time span the whole row, including the avatar */}
                      <div
                        className={cn(
                          'text-muted-foreground mb-1 flex items-center gap-1.5 text-[10px]',
                          isSystem
                            ? 'justify-center text-center'
                            : isMe
                              ? 'justify-end text-right'
                              : 'justify-start text-left'
                        )}
                      >
                        {isSystem ? (
                          <span className="text-secondary-foreground font-semibold">
                            {t('app.lobby.systemLabel') || 'System'}
                          </span>
                        ) : hasSender ? (
                          <Link
                            to={profileLink}
                            title={t('profile.publicProfile')}
                            className={cn(
                              UI.link.chatName,
                              isMe
                                ? 'text-primary'
                                : 'text-secondary-foreground'
                            )}
                          >
                            {msg.sender}
                          </Link>
                        ) : null}

                        <span>•</span>

                        <span>
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <Message align={isMe ? 'end' : 'start'}>
                        {!isSystem && hasSender && (
                          <MessageAvatar className="size-8">
                            <Link
                              to={profileLink}
                              title={t('profile.publicProfile')}
                              className={UI.link.chatAvatar}
                            >
                              <img
                                src={msg.avatarUrl || defaultAvatar}
                                alt={msg.sender}
                                className={UI.avatar.chat}
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src =
                                    defaultAvatar;
                                }}
                              />
                            </Link>
                          </MessageAvatar>
                        )}

                        <MessageContent
                          className={
                            isSystem
                              ? 'items-center'
                              : isMe
                                ? 'items-end'
                                : 'items-start'
                          }
                        >
                          <Bubble
                            align={isSystem ? 'center' : isMe ? 'end' : 'start'}
                            variant={
                              isSystem
                                ? 'system'
                                : isMe
                                  ? 'primary'
                                  : 'secondary'
                            }
                          >
                            <BubbleContent>
                              {isSystem &&
                              msg.targetUsername &&
                              systemPhrase ? (
                                <>
                                  <Link
                                    to={`/profile/${encodeURIComponent(
                                      msg.targetUsername
                                    )}`}
                                    title={t('profile.publicProfile')}
                                    className={UI.link.inline}
                                  >
                                    {msg.targetUsername}
                                  </Link>{' '}
                                  {systemPhrase}
                                </>
                              ) : (
                                msg.text
                              )}
                            </BubbleContent>
                          </Bubble>
                        </MessageContent>
                      </Message>
                    </div>
                  </MessageScrollerItem>
                );
              })}
            </MessageScrollerContent>
          </MessageScrollerViewport>

          <MessageScrollerButton />
        </MessageScroller>
      </div>

      {/* Chat error notice */}
      {errorKey && (
        <div
          role="alert"
          aria-live="polite"
          className={`${UI.feedback.error} mt-2 flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs`}
        >
          <span className="min-w-0 flex-1 break-words">
            {t(errorKey) || errorKey}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className={UI.btn.iconDanger}
            aria-label={t('app.common.dismissNotification') || 'Dismiss'}
            onClick={clearError}
          >
            ×
          </Button>
        </div>
      )}

      {/* Message input */}
      <form onSubmit={handleSubmit} className={`mt-3 ${UI.row.actions}`}>
        <Input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={
            t('app.lobby.sendMessagePlaceholder') ||
            'Send a message to all players...'
          }
          disabled={!isConnected}
          maxLength={CHAT_LIMITS.maxMessageLength}
          className="h-8 text-xs"
        />

        <Button
          type="submit"
          size="sm"
          disabled={
            !isConnected ||
            !inputValue.trim() ||
            inputValue.trim().length > CHAT_LIMITS.maxMessageLength
          }
          className="h-8 px-3"
        >
          <SendIcon className={UI.icon.xs} />

          <span className="sr-only">{t('app.lobby.sendButton') || 'Send'}</span>
        </Button>
      </form>
    </Card>
  );
}
