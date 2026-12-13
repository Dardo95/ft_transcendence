/** Prisma user projections and mappers to the shared `UserPublic` and `UserPrivate` contracts. */
import type { UserPrivate, UserPublic } from '@transcendence/shared';

// Prisma select shared by every endpoint that exposes public user data.
// Keep it in one place so no endpoint can accidentally leak private fields.
export const userPublicSelect = {
  id: true,
  username: true,
  xp: true,
  avatarUrl: true,
  createdAt: true,
} as const;

// Private select used only for the owner of the account.
export const userPrivateSelect = {
  ...userPublicSelect,
  email: true,
  oauthProvider: true,
  // Only read to compute hasPassword. The hash is never returned.
  password: true,
} as const;

// Shapes returned by Prisma for the selects above.
// They are backend-internal and intentionally not part of the shared contract.
type UserPublicRow = {
  id: number;
  username: string;
  xp: number;
  avatarUrl: string | null;
  createdAt: Date;
};

type UserPrivateRow = UserPublicRow & {
  email: string;
  oauthProvider: string | null;
  password: string | null;
};

// Converts a Prisma row to the public user contract.
// Presence is not stored in the database: callers pass it from the live
// socket registry (`SocketRegistryService.isOnline`).
export function toUserPublic(
  row: UserPublicRow,
  isOnline: boolean
): UserPublic {
  return {
    id: row.id,
    username: row.username,
    xp: row.xp,
    isOnline,
    avatarUrl: row.avatarUrl,
    createdAt: row.createdAt.toISOString(),
  };
}

// Converts a Prisma row to the private user contract.
// Only the owner reads it, and they are the one making the request.
export function toUserPrivate(row: UserPrivateRow): UserPrivate {
  return {
    ...toUserPublic(row, true),
    email: row.email,
    oauthProvider: row.oauthProvider,
    hasPassword: row.password !== null,
  };
}
