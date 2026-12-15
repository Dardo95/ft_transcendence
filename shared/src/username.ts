/**
 * Shared username length and format validation rules.
 * Used by: backend auth/user services and frontend registration/profile forms.
 */

/** Minimum allowed username length (characters). */
export const USERNAME_MIN_LENGTH = 3;
/** Maximum allowed username length (characters). */
export const USERNAME_MAX_LENGTH = 20;

/** Matches 3-20 non-whitespace characters. */
export const USERNAME_REGEX = new RegExp(`^\\S{${USERNAME_MIN_LENGTH},${USERNAME_MAX_LENGTH}}$`);

/** Returns true if `value` satisfies the shared username format rule. */
export function isValidUsernameFormat(value: string): boolean {
  return USERNAME_REGEX.test(value);
}
