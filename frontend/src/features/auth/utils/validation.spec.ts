import { describe, expect, it } from 'vitest';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
} from '@transcendence/shared';

import {
  AVATAR_MAX_BYTES,
  validateAvatarFile,
  validateEmail,
  validateLogin,
  validateNewPassword,
  validatePasswordChange,
  validateRegistration,
  validateUsername,
} from './validation';

describe('profile field validation', () => {
  it('validates username changes', () => {
    expect(validateUsername('new-name')).toBeNull();
    expect(validateUsername(' new name ')).toBe(
      'auth.validation.usernameInvalid'
    );
    expect(validateUsername('ab')).toBe('auth.validation.usernameInvalid');
    expect(validateUsername('')).toBe('auth.validation.usernameRequired');
  });

  it('uses the shared username length bounds', () => {
    expect(USERNAME_MIN_LENGTH).toBe(3);
    expect(USERNAME_MAX_LENGTH).toBe(20);
    expect(validateUsername('a'.repeat(USERNAME_MIN_LENGTH - 1))).toBe(
      'auth.validation.usernameInvalid'
    );
    expect(validateUsername('a'.repeat(USERNAME_MIN_LENGTH))).toBeNull();
    expect(validateUsername('a'.repeat(USERNAME_MAX_LENGTH))).toBeNull();
    expect(validateUsername('a'.repeat(USERNAME_MAX_LENGTH + 1))).toBe(
      'auth.validation.usernameInvalid'
    );
  });

  it('validates email changes', () => {
    expect(validateEmail('new@example.com')).toBeNull();
    expect(validateEmail('not-an-email')).toBe('auth.validation.emailInvalid');
    expect(validateEmail('')).toBe('auth.validation.emailRequired');
  });
});

describe('validateLogin', () => {
  it('accepts a valid email and password', () => {
    expect(
      validateLogin({ email: 'player@example.com', password: 'secret' })
    ).toEqual({});
  });

  it('rejects empty and malformed emails', () => {
    expect(validateLogin({ email: '', password: 'secret' }).email).toBe(
      'auth.validation.emailRequired'
    );
    expect(
      validateLogin({ email: 'not-an-email', password: 'secret' }).email
    ).toBe('auth.validation.emailInvalid');
  });

  it('rejects an empty password', () => {
    expect(
      validateLogin({ email: 'player@example.com', password: '' }).password
    ).toBe('auth.validation.passwordRequired');
  });
});

describe('validateNewPassword', () => {
  it('uses the shared password length bounds and letter+digit rule', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8);
    expect(PASSWORD_MAX_LENGTH).toBe(128);
    expect(validateNewPassword('')).toBe('auth.validation.passwordRequired');
    expect(
      validateNewPassword(`a1${'x'.repeat(PASSWORD_MIN_LENGTH - 3)}`)
    ).toBe('auth.validation.passwordTooShort');
    expect(
      validateNewPassword(`a1${'x'.repeat(PASSWORD_MIN_LENGTH - 2)}`)
    ).toBeNull();
    expect(
      validateNewPassword(`a1${'x'.repeat(PASSWORD_MAX_LENGTH - 2)}`)
    ).toBeNull();
    expect(
      validateNewPassword(`a1${'x'.repeat(PASSWORD_MAX_LENGTH - 1)}`)
    ).toBe('auth.validation.passwordTooLong');
  });

  it('rejects passwords without both a letter and a number', () => {
    expect(validateNewPassword('abcdefgh')).toBe(
      'auth.validation.passwordInvalid'
    );
    expect(validateNewPassword('12345678')).toBe(
      'auth.validation.passwordInvalid'
    );
    expect(validateNewPassword('abc1\ndefg')).toBe(
      'auth.validation.passwordInvalid'
    );
  });
});

describe('validateRegistration', () => {
  const validValues = {
    username: 'player-one',
    email: 'player@example.com',
    password: 'a-long-password1',
    confirmPassword: 'a-long-password1',
  };

  it('accepts valid registration data', () => {
    expect(validateRegistration(validValues)).toEqual({});
  });

  it('rejects usernames with spaces or invalid lengths', () => {
    expect(
      validateRegistration({ ...validValues, username: 'player one' }).username
    ).toBe('auth.validation.usernameInvalid');
    expect(
      validateRegistration({ ...validValues, username: 'ab' }).username
    ).toBe('auth.validation.usernameInvalid');
  });

  it('rejects short, weak, and mismatched passwords', () => {
    expect(
      validateRegistration({
        ...validValues,
        password: 'short',
        confirmPassword: 'short',
      }).password
    ).toBe('auth.validation.passwordTooShort');

    expect(
      validateRegistration({
        ...validValues,
        password: 'only-letters',
        confirmPassword: 'only-letters',
      }).password
    ).toBe('auth.validation.passwordInvalid');

    expect(
      validateRegistration({
        ...validValues,
        confirmPassword: 'different-password1',
      }).confirmPassword
    ).toBe('auth.validation.passwordMismatch');
  });
});

describe('validatePasswordChange', () => {
  const values = {
    currentPassword: 'old-password1',
    newPassword: 'new-password1',
    confirmPassword: 'new-password1',
  };

  it('accepts a valid password change', () => {
    expect(validatePasswordChange(values)).toEqual({});
  });

  it('rejects a new password equal to the current one', () => {
    expect(
      validatePasswordChange({
        ...values,
        newPassword: values.currentPassword,
        confirmPassword: values.currentPassword,
      }).newPassword
    ).toBe('auth.validation.samePassword');
  });

  it('rejects a new password without both a letter and a number', () => {
    expect(
      validatePasswordChange({
        ...values,
        newPassword: 'letters-only',
        confirmPassword: 'letters-only',
      }).newPassword
    ).toBe('auth.validation.passwordInvalid');
  });

  it('requires the confirmation to match', () => {
    expect(
      validatePasswordChange({
        ...values,
        confirmPassword: 'different-password1',
      }).confirmPassword
    ).toBe('auth.validation.passwordMismatch');
  });
});

describe('validateAvatarFile', () => {
  it('accepts allowed image types under the size limit', () => {
    expect(
      validateAvatarFile({ type: 'image/png', size: AVATAR_MAX_BYTES })
    ).toBeNull();
    expect(validateAvatarFile({ type: 'image/webp', size: 1024 })).toBeNull();
  });

  it('rejects unsupported types, empty files and oversized images', () => {
    expect(validateAvatarFile({ type: 'image/gif', size: 1024 })).toBe(
      'auth.validation.avatarType'
    );
    expect(validateAvatarFile({ type: 'image/png', size: 0 })).toBe(
      'auth.validation.avatarEmpty'
    );
    expect(
      validateAvatarFile({ type: 'image/png', size: AVATAR_MAX_BYTES + 1 })
    ).toBe('auth.validation.avatarTooLarge');
  });
});
