/** Public player profile view showing presence, social actions, level progress, and stats. */
import { useEffect, useState } from 'react';
import { useLanguage } from '../../../locales/useLanguage';
import { useFriendsStore } from '../../friends/store/useFriendsStore';

import { levelFromXp, type UserPublic } from '@transcendence/shared';

import { UI } from '@/components/layout/layoutStyles';
import { chatSocket } from '@/lib/socket';
import { useAutoDismiss } from '@/hooks/useAutoDismiss';
import { LevelProgress } from './LevelProgress';
import { ProfileStatsSection } from './ProfileStatsSection';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  ConfirmDialog,
} from '../../../components/ui/alert-dialog';

import {
  Ban,
  Unlock,
  UserCheck,
  UserMinus,
  UserPlus,
  UserRound,
} from 'lucide-react';
import defaultAvatar from '../../../assets/default.jpg';

interface ProfilePagePublicProps {
  user: UserPublic;
}

// Blocked users lose all social actions and have their online status hidden.
export function ProfilePagePublic({ user }: ProfilePagePublicProps) {
  const { t } = useLanguage();
  const friends = useFriendsStore((state) => state.friends);
  const blockedUsers = useFriendsStore((state) => state.blockedUsers);
  const sendRequest = useFriendsStore((state) => state.sendFriendRequest);
  const deleteFriend = useFriendsStore((state) => state.deleteFriend);
  const blockUser = useFriendsStore((state) => state.blockUser);
  const unblockUser = useFriendsStore((state) => state.unblockUser);
  const loadFriendsData = useFriendsStore((state) => state.loadFriendsData);
  const friendEntry = friends.find(
    (f) => f.id === user.id || f.username === user.username
  );
  const isFriend = Boolean(friendEntry);
  const isBlocked = blockedUsers.some(
    (u) => u.id === user.id || u.username === user.username
  );

  const [livePresence, setLivePresence] = useState<{
    userId: number;
    isOnline: boolean;
  } | null>(null);
  const [isBlockOpen, setIsBlockOpen] = useState(false);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useAutoDismiss(actionError, () => setActionError(null));

  useEffect(() => {
    void loadFriendsData();
  }, [loadFriendsData]);

  useEffect(() => {
    const handleFriendStatus = (payload?: {
      userId?: number;
      isOnline?: boolean;
    }) => {
      if (
        payload &&
        payload.userId === user.id &&
        typeof payload.isOnline === 'boolean'
      ) {
        setLivePresence({ userId: user.id, isOnline: payload.isOnline });
      }
    };

    chatSocket.on('friend:status', handleFriendStatus);
    return () => {
      chatSocket.off('friend:status', handleFriendStatus);
    };
  }, [user.id]);

  const level = levelFromXp(user.xp);
  const registrationDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '—';
  const friendStatus = friendEntry?.status?.toLowerCase();
  const liveIsOnline =
    livePresence?.userId === user.id ? livePresence.isOnline : undefined;
  const resolvedStatus: 'in_game' | 'online' | 'offline' =
    liveIsOnline === false
      ? 'offline'
      : friendStatus === 'in_game'
        ? 'in_game'
        : friendStatus === 'online' || liveIsOnline === true
          ? 'online'
          : friendStatus === 'offline'
            ? 'offline'
            : user.isOnline
              ? 'online'
              : 'offline';
  const isPlaying = resolvedStatus === 'in_game';
  const isOnline = resolvedStatus === 'online';
  const statusLabel = isPlaying
    ? t('app.friends.inGameStatus') || 'In game'
    : isOnline
      ? t('app.common.online') || 'Online'
      : t('app.common.offline') || 'Offline';
  const statusDotClass = isPlaying
    ? 'bg-accent'
    : isOnline
      ? 'bg-success'
      : 'bg-muted-foreground';
  const statusBadgeClass = isPlaying
    ? UI.badge.statusInGame
    : isOnline
      ? UI.badge.statusOnline
      : UI.badge.statusOffline;

  const handleSendRequest = async () => {
    setIsPending(true);
    setActionError(null);
    try {
      await sendRequest(user.username);
    } catch {
      setActionError(
        t('profile.addFriendFailed') ||
          'Could not send the friend request. Try again.'
      );
    } finally {
      setIsPending(false);
    }
  };

  const handleRemoveFriend = async () => {
    setIsPending(true);
    setActionError(null);
    try {
      await deleteFriend(user.username);
    } catch {
      setActionError(
        t('app.friends.removeFriendError') ||
          'Could not remove this friend. Try again.'
      );
    } finally {
      setIsPending(false);
      setIsRemoveOpen(false);
    }
  };

  const handleBlock = async () => {
    setIsPending(true);
    setActionError(null);
    try {
      await blockUser(user.username);
      toast.success(
        t('profile.blockedSuccess') || 'User blocked successfully.'
      );
    } catch {
      setActionError(
        t('profile.blockFailed') || 'Could not block the user. Try again.'
      );
    } finally {
      setIsPending(false);
      setIsBlockOpen(false);
    }
  };

  const handleUnblock = async () => {
    setIsPending(true);
    setActionError(null);
    try {
      await unblockUser(user.username);
      toast.success(
        t('profile.unblockedSuccess') || 'User unblocked successfully.'
      );
    } catch {
      setActionError(
        t('profile.unblockFailed') || 'Could not unblock the user. Try again.'
      );
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className={UI.shell.page}>
      <div className={UI.shell.container}>
        {/* Card 1: Public identity, status & social actions */}
        <Card className={UI.card.header}>
          <div className="flex flex-col items-center gap-5 text-center lg:flex-row lg:items-center lg:text-left">
            <div className="relative size-28 shrink-0">
              <div className="border-secondary/40 bg-tertiary size-28 overflow-hidden rounded-2xl border-2 shadow-lg">
                <img
                  src={user.avatarUrl || defaultAvatar}
                  alt={user.username}
                  className={UI.avatar.full}
                />
              </div>
              {!isBlocked && (
                <span
                  className={`${UI.avatar.statusDot} right-1.5 bottom-1.5 size-3.5 ${statusDotClass}`}
                  aria-hidden="true"
                />
              )}
            </div>

            <span
              className={`order-first lg:order-last lg:ml-auto lg:self-start ${UI.badge.pillSecondary}`}
            >
              <UserRound className={UI.icon.xs} aria-hidden="true" />
              {t('profile.publicProfileBadge') || 'Player Profile'}
            </span>

            <div className="min-w-0">
              <h1 className="text-foreground text-2xl font-extrabold md:text-3xl">
                {user.username}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                <span className={UI.badge.tag}>#{user.id}</span>
                <span className={UI.badge.tag}>
                  {t('profile.joined') || 'Registered on'}: {registrationDate}
                </span>
              </div>
            </div>
          </div>

          {/* Presence status & friend/block actions */}
          <div className="border-border/80 mt-5 flex flex-col items-center justify-between gap-3 border-t pt-4 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              {isBlocked ? (
                <span
                  className={`${UI.badge.status} ${UI.badge.statusBlocked}`}
                >
                  <Ban className={UI.icon.xs} aria-hidden="true" />
                  {t('profile.blockedUser') || 'Blocked user'}
                </span>
              ) : (
                <>
                  <span className={`${UI.badge.status} ${statusBadgeClass}`}>
                    <span className={`${UI.feedback.dot} ${statusDotClass}`} />
                    {statusLabel}
                  </span>
                  {isFriend && (
                    <span
                      className={`${UI.badge.status} ${UI.badge.statusOnline}`}
                    >
                      <UserCheck
                        className="size-3 shrink-0"
                        aria-hidden="true"
                      />
                      {t('profile.alreadyFriends') || 'Friends'}
                    </span>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-row flex-wrap items-center justify-center gap-2 sm:justify-end">
              {isBlocked ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={() => void handleUnblock()}
                  className={UI.btn.unblock}
                >
                  <Unlock className={UI.icon.sm} aria-hidden="true" />
                  {t('profile.unblockUser') || 'Unblock user'}
                </Button>
              ) : (
                <>
                  {isFriend ? (
                    <ConfirmDialog
                      open={isRemoveOpen}
                      onOpenChange={setIsRemoveOpen}
                      trigger={
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isPending}
                          className={UI.btn.block}
                        >
                          <UserMinus
                            className={UI.icon.sm}
                            aria-hidden="true"
                          />
                          {t('app.friends.deleteFriendTitle') ||
                            'Delete friend'}
                        </Button>
                      }
                      title={
                        t('app.friends.deleteFriendTitle') || 'Delete friend'
                      }
                      description={`${
                        t('app.friends.deleteFriendConfirm') ||
                        'Are you sure you want to remove'
                      } ${user.username} ${
                        t('app.friends.deleteFriendConfirm2') ||
                        'from your friend list?'
                      }`}
                      confirmLabel={
                        isPending
                          ? '...'
                          : t('app.friends.removeButton') || 'Remove'
                      }
                      cancelLabel={t('app.common.cancel') || 'Cancel'}
                      pending={isPending}
                      onConfirm={() => void handleRemoveFriend()}
                    />
                  ) : (
                    <Button
                      variant="secondary"
                      disabled={isPending}
                      onClick={() => void handleSendRequest()}
                      className="gap-2 text-xs font-semibold"
                    >
                      <UserPlus className={UI.icon.sm} aria-hidden="true" />
                      {t('profile.addFriend') || 'Add Friend'}
                    </Button>
                  )}

                  <AlertDialog open={isBlockOpen} onOpenChange={setIsBlockOpen}>
                    <AlertDialogTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isPending}
                        className={UI.btn.block}
                      >
                        <Ban className={UI.icon.sm} aria-hidden="true" />
                        {t('profile.blockUser') || 'Block user'}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          {t('profile.blockUser') || 'Block user'}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {(
                            t('profile.blockUserConfirm') ||
                            'Are you sure you want to block {username}?'
                          ).replace('{username}', user.username)}{' '}
                          {t('profile.blockUserWarning') ||
                            'You will stop being friends, pending requests will be cancelled, and you will not be able to send friend requests or game invitations to each other.'}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter className="flex items-center justify-end gap-2">
                        <AlertDialogCancel>
                          {t('app.common.cancel') || 'Cancel'}
                        </AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() => void handleBlock()}
                        >
                          {t('profile.blockButton') || 'Block'}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            </div>
          </div>

          {actionError && (
            <p className={`mt-3 ${UI.feedback.inlineError}`} role="alert">
              {actionError}
            </p>
          )}
        </Card>

        {/* Card 2: Level progress & match stats */}
        <Card className={UI.card.sectionLarge}>
          <div className={UI.row.header}>
            <h2 className={UI.text.sectionTitle}>
              {t('profile.accountInformation') || 'Account information'}
            </h2>
            <span className={UI.badge.pill}>
              {t('profile.level') || 'Level'} {level}
            </span>
          </div>

          <div className={`mt-5 ${UI.card.innerPadded}`}>
            <LevelProgress xp={user.xp} />
          </div>

          <ProfileStatsSection username={user.username} />
        </Card>
      </div>
    </div>
  );
}
