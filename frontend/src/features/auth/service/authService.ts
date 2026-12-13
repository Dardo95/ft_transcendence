/** HTTP service for authentication, session bootstrap, and profile/avatar mutations. */
import { apiFetch } from '../../../api/api';
import type {
  AuthCredentials,
  ChangePasswordInput,
  ChangePasswordResponse,
  UpdateProfileInput,
  UpdateProfileResponse,
  UserPrivate,
} from '@transcendence/shared';

/** Registers a new local user account. */
export async function registerUser(
  credentials: AuthCredentials
): Promise<void> {
  await apiFetch<void>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

/** Authenticates an existing user and sets the session cookie. */
export async function loginUser(credentials: AuthCredentials): Promise<void> {
  await apiFetch<void>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

/** Terminates the active server session. */
export async function logoutUser(): Promise<void> {
  await apiFetch<void>('/auth/logout', {
    method: 'POST',
  });
}

/** Bootstraps the current session; returns null when unauthenticated. */
export async function fetchSession(): Promise<UserPrivate | null> {
  const response = await apiFetch<{ user: UserPrivate | null }>(
    '/auth/session',
    {
      method: 'GET',
    }
  );
  return response.user ?? null;
}

/** Fetches the authenticated user's private profile (throws 401 if unauthenticated). */
export async function getMyProfile(): Promise<UserPrivate> {
  return apiFetch<UserPrivate>('/users/me', {
    method: 'GET',
  });
}

/** Updates editable profile fields; business conflicts return HTTP 200 with an `outcome` field. */
export async function updateMyProfile(
  input: UpdateProfileInput
): Promise<UpdateProfileResponse> {
  return apiFetch<UpdateProfileResponse>('/users/me', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

/** Changes a local account's password (backend reports validation/OAuth errors as HTTP 400/403). */
export async function changeMyPassword(
  input: ChangePasswordInput
): Promise<ChangePasswordResponse> {
  return apiFetch<ChangePasswordResponse>('/users/me/password', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

function avatarFilename(blob: Blob): string {
  if (blob.type === 'image/png') return 'avatar.png';
  if (blob.type === 'image/webp') return 'avatar.webp';
  return 'avatar.jpg';
}

/** Uploads a cropped avatar image as multipart/form-data and returns the updated profile. */
export async function updateMyAvatar(blob: Blob): Promise<UserPrivate> {
  const formData = new FormData();
  formData.append('avatar', blob, avatarFilename(blob));

  return apiFetch<UserPrivate>('/users/me/avatar', {
    method: 'POST',
    body: formData,
  });
}
