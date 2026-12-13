/** Collapsible global lobby chat panel with auto-scrolling messages, unread badge, and error notices. */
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
import { ChevronDown, MessageSquareIcon, SendIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { UI } from '@/components/layout/layoutStyles';
import defaultAvatar from '@/assets/default.jpg';

import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useSocketStore } from '@/stores/useSocketStore';
import { useChatStore } from '../store/useChatStore';
import { useLanguage } from '@/locales/useLanguage';
import { useCollapsibleState } from '@/hooks/useCollapsibleState';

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
  const panelId = React.useId();
  const [isOpen, setIsOpen] = useCollapsibleState('lobby_panel_chat', true);
  const [seenCount, setSeenCount] = React.useState(messages.length);

  const unreadCount = isOpen ? 0 : Math.max(0, messages.length - seenCount);
  const toggleLabel = isOpen
    ? t('app.lobby.collapseSection') || 'Collapse section'
    : t('app.lobby.expandSection') || 'Expand section';

  const handleToggleOpen = () => {
    setIsOpen((prev) => {
      if (prev) {
        setSeenCount(messages.length);
      }
      return !prev;
    });
  };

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
    <Card
      className={
        isOpen
          ? 'flex h-80 min-h-0 flex-col p-3 lg:h-auto lg:min-h-48 lg:flex-1'
          : 'flex shrink-0 flex-col p-3'
      }
    >
      {/* Header & connection status */}
      <div
        className={`flex items-center justify-between gap-2 ${
          isOpen ? 'border-border mb-2 border-b pb-2' : ''
        }`}
      >
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={handleToggleOpen}
          className={`${UI.lobbyNotifications.boardTitle} focus-visible:ring-foreground/50 cursor-pointer rounded-md focus-visible:ring-2 focus-visible:outline-none`}
        >
          <MessageSquareIcon
            className={`${UI.icon.sm} text-secondary`}
            aria-hidden="true"
          />
          <span>{t('app.lobby.globalChat') || 'Global Chat'}</span>
        </button>

        <div className="flex items-center gap-2">
          {!isOpen && unreadCount > 0 && (
            <span className={UI.lobbyNotifications.boardCountActive}>
              {(t('app.lobby.unreadMessages') || '{count} new').replace(
                '{count}',
                String(unreadCount)
              )}
            </span>
          )}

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

          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={panelId}
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={handleToggleOpen}
            className={UI.lobbySettings.collapseToggle}
          >
            <ChevronDown
              className={`${UI.icon.sm} transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div id={panelId} className="flex min-h-0 flex-1 flex-col">
          {/* Message list */}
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
                          ? t('app.lobby.userDisconnected') ||
                            'has disconnected'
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
                              <span className="text-tertiary-foreground font-semibold">
                                {t('app.lobby.systemLabel') || 'System'}
                              </span>
                            ) : hasSender ? (
                              <Link
                                to={profileLink}
                                title={t('profile.publicProfile')}
                                className={cn(
                                  UI.link.chatName,
                                  'text-tertiary-foreground'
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
                                align={
                                  isSystem ? 'center' : isMe ? 'end' : 'start'
                                }
                                variant={
                                  isSystem
                                    ? 'system'
                                    : isMe
                                      ? 'secondary'
                                      : 'primary'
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

          {/* Composer form */}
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
              className={`h-8 text-xs ${UI.ui.inputSecondary}`}
            />

            <Button
              type="submit"
              size="sm"
              disabled={
                !isConnected ||
                !inputValue.trim() ||
                inputValue.trim().length > CHAT_LIMITS.maxMessageLength
              }
              className={`h-8 px-3 ${UI.btn.secondary}`}
            >
              <SendIcon className={UI.icon.xs} />

              <span className="sr-only">
                {t('app.lobby.sendButton') || 'Send'}
              </span>
            </Button>
          </form>
        </div>
      )}
    </Card>
  );
}
