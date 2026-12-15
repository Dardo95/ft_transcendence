/** Incoming friend request cards with accept and reject actions. */
import { useState } from 'react';
import { toast } from 'sonner';

import { useFriendsStore } from '../store/useFriendsStore';
import { useLanguage } from '@/locales/useLanguage';

import { Button } from '@/components/ui/button';
import { UI } from '@/components/layout/layoutStyles';

type IncomingFriendRequestVariant = 'lobby' | 'profile';

interface IncomingFriendRequestProps {
  variant?: IncomingFriendRequestVariant;
}

export function IncomingFriendRequest({
  variant = 'lobby',
}: IncomingFriendRequestProps) {
  const { t } = useLanguage();
  const { incomingFriendRequests, acceptFriendRequest, rejectFriendRequest } =
    useFriendsStore();
  const [pendingRequestId, setPendingRequestId] = useState<number | null>(null);

  if (incomingFriendRequests.length === 0) return null;

  const cardClass =
    variant === 'profile'
      ? UI.card.incomingProfileSecondary
      : UI.card.incomingSecondary;

  const handleAction = async (
    requestId: number,
    action: 'accept' | 'reject'
  ) => {
    if (pendingRequestId !== null) return;

    setPendingRequestId(requestId);
    try {
      if (action === 'accept') {
        await acceptFriendRequest(requestId);
      } else {
        await rejectFriendRequest(requestId);
      }
    } catch {
      toast.error(
        action === 'accept'
          ? t('app.friends.acceptRequestError') ||
              'Could not accept the friend request. Try again.'
          : t('app.friends.rejectRequestError') ||
              'Could not reject the friend request. Try again.'
      );
    } finally {
      setPendingRequestId(null);
    }
  };

  return (
    <div className={UI.form.stack}>
      {incomingFriendRequests.map((req) => {
        const isPending = pendingRequestId === req.id;

        return (
          <div key={req.id} className={cardClass} aria-busy={isPending}>
            <p className={UI.text.center}>
              <strong>{req.from?.username || t('profile.someone')}</strong>{' '}
              {t('app.friends.friendRequestText') ||
                'sent you a friend request.'}
            </p>

            <div className={UI.row.actions}>
              <Button
                type="button"
                size="sm"
                disabled={pendingRequestId !== null}
                className={`${UI.btn.success} flex-1`}
                onClick={() => void handleAction(req.id, 'accept')}
              >
                {isPending ? '...' : t('app.lobby.acceptButton') || 'Accept'}
              </Button>

              <Button
                type="button"
                size="sm"
                variant="tertiary"
                disabled={pendingRequestId !== null}
                onClick={() => void handleAction(req.id, 'reject')}
              >
                {isPending ? '...' : t('app.friends.rejectButton') || 'Reject'}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
