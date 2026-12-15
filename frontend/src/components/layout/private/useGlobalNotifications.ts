/** Hook that surfaces global Sonner toasts for incoming lobby invites and friend requests. */

import { TIMING_DEFAULTS } from '@transcendence/shared';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { UI } from '@/components/layout/layoutStyles';
import type { LobbyInvitation } from '@/features/lobby/store/useLobbyStore';
import { useMatchGuardStore } from '@/features/game/store/useMatchGuardStore';
import { chatSocket } from '@/lib/socket';
import { useLanguage } from '@/locales/useLanguage';

interface FriendRequestEvent {
  id?: number | string;
}

/**
 * Listens for real-time lobby invitations and friend requests while the user
 * is authenticated and surfaces global Sonner toasts when they are away from
 * the views that already show them inline.
 */
export function useGlobalNotifications(isAuthenticated: boolean): void {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const pathnameRef = useRef(pathname);
  const tRef = useRef(t);
  const activeToastIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    pathnameRef.current = pathname;
    tRef.current = t;

    if (pathname === '/lobby') {
      activeToastIdsRef.current.forEach((id) => toast.dismiss(id));
      activeToastIdsRef.current.clear();
    }
  }, [pathname, t]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const goToLobby = (toastId: string) => {
      toast.dismiss(toastId);
      activeToastIdsRef.current.delete(toastId);
      const { request, abandon } = useMatchGuardStore.getState();
      request({
        abandon,
        proceed: () => navigate('/lobby'),
      });
    };

    const handleLobbyInvitation = (invitation: LobbyInvitation) => {
      if (pathnameRef.current === '/lobby') return;
      const translate = tRef.current;
      const toastId = `lobby-invite-${invitation.id}`;
      activeToastIdsRef.current.add(toastId);
      toast.info(
        `${invitation.inviterUsername} ${translate('app.lobby.invitesYou')}`,
        {
          id: toastId,
          duration: TIMING_DEFAULTS.notificationToastDurationMs,
          className: UI.feedback.toastHighlight,
          action: {
            label: translate('app.notifications.viewInLobby'),
            onClick: () => goToLobby(toastId),
          },
          onDismiss: () => activeToastIdsRef.current.delete(toastId),
          onAutoClose: () => activeToastIdsRef.current.delete(toastId),
        }
      );
    };

    const handleIncomingFriendRequest = (payload?: FriendRequestEvent) => {
      if (
        pathnameRef.current === '/lobby' ||
        pathnameRef.current === '/profile'
      ) {
        return;
      }
      const translate = tRef.current;
      const toastId =
        payload?.id !== undefined
          ? `friend-request-${payload.id}`
          : 'friend-request';
      activeToastIdsRef.current.add(toastId);
      toast.info(translate('app.notifications.newFriendRequest'), {
        id: toastId,
        duration: TIMING_DEFAULTS.notificationToastDurationMs,
        className: UI.feedback.toastHighlight,
        action: {
          label: translate('app.notifications.viewInLobby'),
          onClick: () => goToLobby(toastId),
        },
        onDismiss: () => activeToastIdsRef.current.delete(toastId),
        onAutoClose: () => activeToastIdsRef.current.delete(toastId),
      });
    };

    chatSocket.on('lobby:invitation', handleLobbyInvitation);
    chatSocket.on('friend:incoming_request', handleIncomingFriendRequest);

    return () => {
      chatSocket.off('lobby:invitation', handleLobbyInvitation);
      chatSocket.off('friend:incoming_request', handleIncomingFriendRequest);
    };
  }, [isAuthenticated, navigate]);
}
