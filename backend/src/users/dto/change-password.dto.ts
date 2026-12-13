/** Request DTO for changing the authenticated user's password. */
import { IsString, MaxLength, MinLength } from 'class-validator';
import { PASSWORD_MAX_LENGTH } from '@transcendence/shared';
import { IsPassword } from '../password.rules.js';

export class ChangePasswordDto {
  // Only checked against the stored hash: old accounts may predate the rule.
  @IsString()
  @MinLength(1)
  @MaxLength(PASSWORD_MAX_LENGTH)
  currentPassword: string;

  @IsPassword()
  newPassword: string;
}
