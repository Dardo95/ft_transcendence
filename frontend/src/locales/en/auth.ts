/**
 * English authentication translations.
 * Category: Translation Resource
 *
 * Contains user-facing strings related to:
 * - Login.
 * - Registration.
 * - Authentication errors.
 *
 * Translation resources must not contain application logic.
 */

export const authEn = {
  login: {
    tab: 'Log In',
    heading: 'Ready for another round?',
    subheading: 'Log in to continue your game.',
    connecting: 'Connecting...',
    playNow: 'Enter the Game',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    orContinueWith: 'or',
    continueGoogle: 'Continue with Google',
    noAccount: "Don't have an account?",
    registerInstead: 'Register',
  },
  register: {
    tab: 'Create Account',
    heading: 'Join us to enjoy the game',
    subheading: 'Register to start playing.',
    connecting: 'Registering...',
    playNow: 'Register',
    newUser: 'New User',
    userPlaceholder: 'Enter your user',
    confirmPassword: 'Confirm password',
    confirmPasswordPlaceholder: 'Repeat your password',
    alreadyHaveAccount: 'Already have an account? ',
    loginInstead: ' Log in',
  },
  validation: {
    emailRequired: 'Email is required.',
    emailInvalid: 'Enter a valid email address.',
    emailTooLong: 'Email must be {emailMax} characters or fewer.',
    usernameRequired: 'Username is required.',
    usernameInvalid: 'Username must be 3-20 characters with no spaces.',
    passwordRequired: 'Password is required.',
    passwordTooShort: 'Password must be at least {passwordMin} characters.',
    passwordTooLong: 'Password must be {passwordMax} characters or fewer.',
    passwordInvalid:
      'Password must be {passwordMin}-{passwordMax} characters with at least one letter and one number.',
    passwordConfirmationRequired: 'Confirm your new password.',
    passwordMismatch: 'Passwords do not match.',
    currentPasswordRequired: 'Enter your current password.',
    currentPasswordInvalid: 'The current password is incorrect.',
    samePassword: 'The new password must be different from the current one.',
    passwordUpdateFailed: 'Could not change the password. Try again.',
    oauthAccount: 'Google accounts do not have a local password.',
    avatarType: 'Only JPG, PNG or WebP images are allowed.',
    avatarTooLarge: 'The image must be {avatarMaxMb} MB or smaller.',
    avatarEmpty: 'The selected file is empty.',
    avatarInvalidImage: 'The image could not be processed.',
    avatarUploadFailed: 'Could not upload the avatar. Try again.',
  },
  errors: {
    login: 'Unable to log in.',
    register: 'Unable to register the account.',
    emailTaken: 'This email or username is already in use.',
    invalidCredentials: 'Incorrect email or password.',
    validation: 'Please review the form data.',
    sessionExpired: 'Your session has expired. Please log in again.',
  },
};
