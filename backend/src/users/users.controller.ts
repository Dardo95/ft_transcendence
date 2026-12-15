/** HTTP endpoints for user profiles, avatars, search, friendships, and blocking. */
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { Response } from 'express';
import { AuthService } from '../auth/auth.service.js';
import {
  ACCESS_TOKEN_COOKIE,
  accessTokenCookieOptions,
} from '../auth/auth-cookie.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { SearchUsersDto } from './dto/search-users.dto.js';
import { SendFriendRequestDto } from './dto/send-friend-request.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { FriendshipsService } from './friendships.service.js';
import { UsersService } from './users.service.js';
import { ChatGateway } from '../chat/chat.gateway.js';
import { GameManagerService } from '../game/sessions/game-manager.service.js';
import { FileInterceptor } from '@nestjs/platform-express';
import { AVATAR_MAX_BYTES } from '@transcendence/shared';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly friendships: FriendshipsService,
    private readonly chatGateway: ChatGateway,
    private readonly authService: AuthService,
    private readonly gameManager: GameManagerService
  ) {}

  private emitToUser(userId: number, event: string, data: unknown) {
    const server = this.chatGateway?.server;
    if (!server) return;

    server.to(`user:${userId}`).emit(event, data);
  }

  /** Returns the authenticated user's private profile. */
  @Get('me')
  me(@CurrentUser('sub') userId: number) {
    return this.usersService.findPrivateById(userId);
  }

  /** Returns the authenticated user's active game ID, if any (including PRACTICE mode). */
  @Get('me/active-game')
  activeGame(@CurrentUser('sub') userId: number): { gameId: string | null } {
    return { gameId: this.gameManager.getActiveGameIdForUser(userId) };
  }

  /** Updates the authenticated user's profile and refreshes the JWT cookie and live sockets on rename. */
  @Patch('me')
  @HttpCode(HttpStatus.OK)
  async updateMe(
    @CurrentUser('sub') userId: number,
    @CurrentUser('sid') sessionId: string | undefined,
    @Body() dto: UpdateProfileDto,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this.usersService.updatePrivate(userId, dto);

    // The JWT and live sockets carry the username: refresh both after a rename.
    if (
      result.outcome === 'updated' &&
      result.user &&
      dto.username !== undefined
    ) {
      const { id, username } = result.user;
      res.cookie(
        ACCESS_TOKEN_COOKIE,
        this.authService.issueAccessToken({ id, username }, sessionId),
        accessTokenCookieOptions()
      );
      this.chatGateway?.refreshUserIdentity(id, username);
    }

    return result;
  }

  /** Changes the authenticated user's password after verifying the current one. */
  @Patch('me/password')
  @HttpCode(HttpStatus.OK)
  changePassword(
    @CurrentUser('sub') userId: number,
    @Body() dto: ChangePasswordDto
  ) {
    return this.usersService.changePassword(userId, dto);
  }

  /** Validates and saves an uploaded avatar image for the authenticated user. */
  @Post('me/avatar')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('avatar', {
      limits: { fileSize: AVATAR_MAX_BYTES },
      fileFilter: (_req, file, cb) => {
        const allowed = ['image/png', 'image/jpeg', 'image/webp'];
        if (!allowed.includes(file.mimetype)) {
          return cb(new BadRequestException('Unsupported image type'), false);
        }
        cb(null, true);
      },
    })
  )
  uploadAvatar(
    @CurrentUser('sub') userId: number,
    @UploadedFile() file?: Express.Multer.File
  ) {
    if (!file) {
      throw new BadRequestException('Avatar file is required');
    }
    return this.usersService.updateAvatar(userId, file);
  }

  /** Sends or auto-accepts a friend request and notifies affected users over WebSocket. */
  @Post('me/friend-requests')
  @HttpCode(HttpStatus.OK)
  async requestFriend(
    @CurrentUser('sub') userId: number,
    @Body() dto: SendFriendRequestDto
  ) {
    const result = await this.friendships.request(userId, dto.username);
    if (
      result &&
      typeof result === 'object' &&
      'outcome' in result &&
      result.outcome === 'created' &&
      'addresseeId' in result
    ) {
      this.emitToUser(
        Number(result.addresseeId),
        'friend:incoming_request',
        result
      );
    }
    if (result.outcome === 'accepted') {
      this.emitToUser(Number(result.requesterId), 'friend:accepted', result);
      this.emitToUser(Number(result.addresseeId), 'friend:updated', result);
    }
    return result;
  }

  /** Lists incoming or outgoing pending friend requests for the authenticated user. */
  @Get('me/friend-requests')
  listRequests(
    @CurrentUser('sub') userId: number,
    @Query('type') type = 'incoming'
  ) {
    if (type === 'incoming') return this.friendships.listIncoming(userId);
    if (type === 'outgoing') return this.friendships.listOutgoing(userId);
    throw new BadRequestException('type must be incoming or outgoing');
  }

  /** Accepts a pending friend request and notifies both users over WebSocket. */
  @Post('me/friend-requests/:id/accept')
  async acceptFriend(
    @CurrentUser('sub') userId: number,
    @Param('id', ParseIntPipe) id: number
  ) {
    const result = await this.friendships.accept(userId, id);
    if (result && typeof result === 'object') {
      const requesterId = (result as any).requesterId;
      const addresseeId = (result as any).addresseeId;
      if (requesterId)
        this.emitToUser(Number(requesterId), 'friend:accepted', result);
      if (addresseeId)
        this.emitToUser(Number(addresseeId), 'friend:updated', result);
    }
    return result;
  }

  /** Rejects a pending friend request and notifies the requester over WebSocket. */
  @Post('me/friend-requests/:id/reject')
  async rejectFriend(
    @CurrentUser('sub') userId: number,
    @Param('id', ParseIntPipe) id: number
  ) {
    const result = await this.friendships.reject(userId, id);
    if (result && typeof result === 'object') {
      const requesterId = (result as any).requesterId;
      if (requesterId)
        this.emitToUser(Number(requesterId), 'friend:rejected', result);
    }
    return result;
  }

  /** Lists accepted friends with their live online and in-game presence status. */
  @Get('me/friends')
  listFriends(@CurrentUser('sub') userId: number) {
    return this.friendships.listFriends(userId);
  }

  /** Removes an accepted friendship and notifies the other user over WebSocket. */
  @Delete('me/friends/:username')
  async removeFriend(
    @CurrentUser('sub') userId: number,
    @Param('username') username: string
  ) {
    const result = await this.friendships.remove(userId, username);
    if (result && typeof result === 'object') {
      const otherId =
        userId === (result as any).requesterId
          ? (result as any).addresseeId
          : (result as any).requesterId;
      if (otherId) this.emitToUser(Number(otherId), 'friend:removed', result);
    }
    return result;
  }

  /** Lists users currently blocked by the authenticated user. */
  @Get('me/blocked')
  listBlocked(@CurrentUser('sub') userId: number) {
    return this.friendships.listBlocked(userId);
  }

  /** Blocks a user, drops any existing relationship, and notifies them to refresh their lists. */
  @Post('me/blocked')
  async blockUser(
    @CurrentUser('sub') userId: number,
    @Body() dto: SendFriendRequestDto
  ) {
    const result = await this.friendships.block(userId, dto.username);

    // Blocking drops any friendship or pending request, so the blocked user's
    // lists are stale. Reuse the friend-removed event their client already
    // listens to in order to reload friends, requests and blocked users.
    const otherId =
      result.requesterId === userId ? result.addresseeId : result.requesterId;
    if (otherId) {
      this.emitToUser(Number(otherId), 'friend:removed', {
        message: 'User blocked',
        requesterId: result.requesterId,
        addresseeId: result.addresseeId,
      });
    }

    return result;
  }

  /** Removes a block previously placed on the target user. */
  @Delete('me/blocked/:username')
  unblockUser(
    @CurrentUser('sub') userId: number,
    @Param('username') username: string
  ) {
    return this.friendships.unblock(userId, username);
  }

  /** Returns a user's public profile and live online status by username. */
  @Get(':username')
  findByUsername(@Param('username') username: string) {
    return this.usersService.findByUsername(username);
  }

  /** Searches users by username substring with pagination. */
  @Get()
  search(@Query() query: SearchUsersDto) {
    return this.usersService.search(query);
  }
}
