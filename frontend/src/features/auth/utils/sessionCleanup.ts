import { useChatStore } from '@/features/chat/store/useChatStore';
import { useLobbyStore } from '@/features/chat/store/useLobbyStore';
import { useFriendsStore } from '@/features/friends/store/useFriendsStore';
import { useMatchGuardStore } from '@/features/game/store/useMatchGuardStore';
import { useSocketStore } from '@/stores/useSocketStore';

/**
 * Resets all user-scoped client stores and disconnects realtime sockets.
 * Shared by both explicit logout and 401/WS session expiration so no previous
 * user data or active guards linger across sessions.
 */
export function resetUserStores(): void {
  useSocketStore.getState().reset();
  useFriendsStore.getState().reset();
  useChatStore.getState().clearMessages();
  useLobbyStore.getState().reset();
  useMatchGuardStore.getState().disarm();
}
