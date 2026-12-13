/** Request DTO for local account registration. */
import { IsEmail, MaxLength } from 'class-validator';
import { EMAIL_MAX_LENGTH } from '@transcendence/shared';
import { IsPassword } from '../../users/password.rules.js';
import { IsUsername } from '../../users/username.rules.js';

export class RegisterDto {
  @IsEmail()
  @MaxLength(EMAIL_MAX_LENGTH)
  email: string;

  @IsUsername()
  username: string;

  @IsPassword()
  password: string;
}
