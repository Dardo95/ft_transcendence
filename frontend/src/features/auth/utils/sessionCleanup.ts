/** Shared teardown helper that resets all user-scoped stores and sockets on logout or expiration. */
import { useChatStore } from '@/features/chat/store/useChatStore';
import { useLobbyStore } from '@/features/lobby/store/useLobbyStore';
import { useFriendsStore } from '@/features/friends/store/useFriendsStore';
import { useMatchGuardStore } from '@/features/game/store/useMatchGuardStore';
import { useSocketStore } from '@/stores/useSocketStore';

/** Clears user-scoped client stores and disconnects realtime sockets across logout and 401 expiry. */
export function resetUserStores(): void {
  useSocketStore.getState().reset();
  useFriendsStore.getState().reset();
  useChatStore.getState().clearMessages();
  useLobbyStore.getState().reset();
  useMatchGuardStore.getState().disarm();
}
