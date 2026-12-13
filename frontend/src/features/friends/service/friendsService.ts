/** HTTP service for friends, incoming friend requests, and blocked user management. */
import type { BlockedUser, UserPublic } from '@transcendence/shared';
import { apiFetch } from '../../../api/api';

export interface FriendUser extends UserPublic {
  status?: 'online' | 'in_game' | 'offline';
  currentGameId?: string | null;
}

export interface FriendRequestItem {
  id: number;
  createdAt: string;
  from?: FriendUser;
  to?: FriendUser;
}

export type SendFriendRequestOutcome =
  'created' | 'already_exists' | 'not_found' | 'self' | 'blocked';

export interface SendFriendRequestResult {
  outcome: SendFriendRequestOutcome;
  status?: string;
  message?: string;
}

/** Sends a friend request to the target username. */
export async function sendFriendRequest(
  username: string
): Promise<SendFriendRequestResult> {
  return apiFetch('/users/me/friend-requests', {
    method: 'POST',
    body: JSON.stringify({ username: username.trim() }),
  });
}

/** Fetches the authenticated user's confirmed friends list. */
export async function fetchFriends(): Promise<FriendUser[]> {
  return apiFetch('/users/me/friends', { method: 'GET' });
}

/** Fetches pending incoming friend requests for the authenticated user. */
export async function fetchIncomingRequests(): Promise<FriendRequestItem[]> {
  return apiFetch('/users/me/friend-requests', { method: 'GET' });
}

/** Accepts an incoming friend request by ID. */
export async function acceptFriendRequest(
  requestId: number
): Promise<{ message: string }> {
  return apiFetch(`/users/me/friend-requests/${requestId}/accept`, {
    method: 'POST',
  });
}

/** Rejects an incoming friend request by ID. */
export async function rejectFriendRequest(
  requestId: number
): Promise<{ message: string }> {
  return apiFetch(`/users/me/friend-requests/${requestId}/reject`, {
    method: 'POST',
  });
}

/** Removes an existing friend by username. */
export async function removeFriend(
  username: string
): Promise<{ message: string }> {
  return apiFetch(`/users/me/friends/${encodeURIComponent(username)}`, {
    method: 'DELETE',
  });
}

/** Fetches all users blocked by the authenticated account. */
export async function getBlockedUsers(): Promise<BlockedUser[]> {
  return apiFetch('/users/me/blocked', { method: 'GET' });
}

/** Blocks a user by username, severing friendship and pending requests. */
export async function blockUser(username: string): Promise<unknown> {
  return apiFetch('/users/me/blocked', {
    method: 'POST',
    body: JSON.stringify({ username: username.trim() }),
  });
}

/** Unblocks a previously blocked user by username. */
export async function unblockUser(
  username: string
): Promise<{ message: string }> {
  return apiFetch(`/users/me/blocked/${encodeURIComponent(username)}`, {
    method: 'DELETE',
  });
}
