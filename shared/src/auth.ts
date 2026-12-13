/**
 * Authentication request and response payload types.
 * Used by: backend auth controller/services and frontend auth service/store.
 */

import type { UserPrivate } from "./users.js";

export interface AuthCredentials {
  email: string;
  password: string;
  username?: string;
}

export interface AuthResponse {
  user: UserPrivate;
}
