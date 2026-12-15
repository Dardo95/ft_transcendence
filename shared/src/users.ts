/**
 * Shared user profile, account update, and block-list types.
 * Used by: backend users/friends controllers and frontend profile/friends views.
 */

export interface UserPublic {
  id: number;
  username: string;
  xp: number;
  isOnline: boolean;
  avatarUrl: string | null;
  createdAt: string;
}

// Represents the private information of a user, including sensitive data.
export interface UserPrivate extends UserPublic {
  email: string;
  oauthProvider: string | null;
  hasPassword: boolean; // false for Google-only accounts
}

// Editable fields of the authenticated user's own profile.
export interface UpdateProfileInput {
  username?: string;
  email?: string;
  /** Required when changing the email address. */
  currentPassword?: string;
}

// Possible outcomes of a profile update operation.
export type UpdateProfileOutcome =
  "updated" | "username_taken" | "email_taken" | "invalid_username" | "invalid_email";

// Response returned after attempting to update a user's profile.
export interface UpdateProfileResponse {
  outcome: UpdateProfileOutcome;
  user?: UserPrivate;
}

// Credentials required to change the password of a local account.
export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

// Response returned after a successful password change.
export interface ChangePasswordResponse {
  message: string;
}

// Represents a blocked user, including the friendship row ID and the public information of the blocked user.
export interface BlockedUser {
  /** Friendship row ID. */
  id: number;
  createdAt: string;
  user: UserPublic;
}
