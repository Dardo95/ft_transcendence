/**
 * Shared password length and format validation rules.
 * Used by: backend auth/profile DTOs and frontend registration/password forms.
 */

/** Minimum allowed password length (characters). */
export const PASSWORD_MIN_LENGTH = 8;
/** Maximum allowed password length (characters). */
export const PASSWORD_MAX_LENGTH = 128;

/** Matches 8-128 characters containing at least one ASCII letter and one digit. */
export const PASSWORD_REGEX = new RegExp(
  `^(?=.*[A-Za-z])(?=.*\\d).{${PASSWORD_MIN_LENGTH},${PASSWORD_MAX_LENGTH}}$`,
);

/** Returns true if `value` satisfies the shared password format rule. */
export function isValidPasswordFormat(value: string): boolean {
  return PASSWORD_REGEX.test(value);
}
