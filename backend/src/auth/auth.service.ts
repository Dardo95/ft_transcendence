/** Authentication business logic for local credentials, Google OAuth, sessions, and JWT issuance. */
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../database/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { OAuth2Client } from 'google-auth-library';
import type { UserPrivate } from '@transcendence/shared';
import { toUserPrivate, userPrivateSelect } from '../users/user.mapper.js';
import { toUsernameBase, withUsernameSuffix } from '../users/username.rules.js';

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService
  ) {}

  /** Hashes the password, creates a local user account, and returns a signed JWT. */
  async register(data: RegisterDto) {
    const email = data.email.trim().toLowerCase();
    const username = data.username.trim();

    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { username: { equals: username, mode: 'insensitive' } },
        ],
      },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException('Email or username already in use');
    }

    const passwordHash = await argon2.hash(data.password);

    try {
      await this.prisma.user.create({
        data: {
          email,
          username,
          password: passwordHash,
        },
        select: {
          id: true,
          username: true,
          email: true,
          xp: true,
          createdAt: true,
        },
      });
      return this.login({ email: email, password: data.password });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code: string }).code === 'P2002'
      ) {
        throw new ConflictException('Email or username already in use');
      }
      throw error;
    }
  }

  /** Verifies email and password credentials and returns a signed JWT. */
  async login(data: LoginDto) {
    const email = data.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) throw new UnauthorizedException('Invalid credentials');

    if (!user.password) throw new UnauthorizedException('Invalid credentials');

    const isPasswordValid = await argon2.verify(user.password, data.password);
    if (!isPasswordValid)
      throw new UnauthorizedException('Invalid credentials');

    return this.sign({ id: user.id, username: user.username });
  }

  /** Exchanges a Google OAuth code, links or creates the user account, and returns a signed JWT. */
  async googleLogin(code: string, callbackUrl?: string) {
    const redirectUri = callbackUrl || process.env.GOOGLE_CALLBACK_URL!;

    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!response.ok) {
      throw new UnauthorizedException('Google token exchange failed');
    }

    const tokens = await response.json();

    const ticket = await this.googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email) {
      throw new UnauthorizedException('Invalid Google account');
    }

    if (!payload.email_verified) {
      throw new UnauthorizedException('Google email is not verified');
    }

    const googleId = payload.sub;
    const email = payload.email.toLowerCase();

    let user = await this.prisma.user.findFirst({
      where: {
        oauthProvider: 'google',
        oauthId: googleId,
      },
    });

    if (!user) {
      user = await this.prisma.user.findUnique({
        where: {
          email,
        },
      });
    }

    if (user) {
      if (user.oauthId !== googleId) {
        user = await this.prisma.user.update({
          where: {
            id: user.id,
          },
          data: {
            oauthProvider: 'google',
            oauthId: googleId,
          },
        });
      }
    }

    if (!user) {
      const base = toUsernameBase(payload.name?.trim() || email.split('@')[0]);
      let username = base;
      let suffix = 2;

      while (
        await this.prisma.user.findFirst({
          where: { username: { equals: username, mode: 'insensitive' } },
          select: { id: true },
        })
      ) {
        username = withUsernameSuffix(base, suffix);
        suffix++;
      }

      user = await this.prisma.user.create({
        data: {
          email,
          username,
          password: null,
          oauthProvider: 'google',
          oauthId: googleId,
        },
      });
    }

    return this.sign({ id: user.id, username: user.username });
  }

  /** Verifies a JWT token and returns the corresponding private user profile, or null. */
  async getSession(token?: string): Promise<{ user: UserPrivate | null }> {
    if (!token) {
      return { user: null };
    }

    try {
      const payload = await this.jwtService.verifyAsync<{ sub: number }>(token);
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: userPrivateSelect,
      });
      return { user: user ? toUserPrivate(user) : null };
    } catch {
      return { user: null };
    }
  }

  /**
   * Re-issues a token, e.g. after a username change. Pass the current `sid`
   * so the browser keeps its session and its other tabs stay connected.
   */
  issueAccessToken(
    user: { id: number; username: string },
    sessionId?: string
  ): string {
    return this.sign(user, sessionId);
  }

  // `sid` identifies the browser: its tabs share the cookie, other browsers
  // get a new one on login. The realtime gateways use it to tell them apart.
  private sign(
    user: { id: number; username: string },
    sessionId: string = randomUUID()
  ) {
    const payload = {
      sub: user.id,
      username: user.username,
      sid: sessionId,
    };
    return this.jwtService.sign(payload);
  }
}
