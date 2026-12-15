/** Request DTO targeting another user by username for friend or block actions. */
import { IsUsername } from '../username.rules.js';

export class SendFriendRequestDto {
  @IsUsername()
  username!: string;
}
