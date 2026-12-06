import { IsOptional, IsString, MaxLength } from 'class-validator';
import { USERNAME_MAX_LENGTH } from '@transcendence/shared';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(USERNAME_MAX_LENGTH)
  username?: string;

  @IsOptional()
  @IsString()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  currentPassword?: string;
}
