/** HTTP endpoints for registration, login, session lookup, logout, and Google OAuth. */
import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Res,
  Req,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import type { Response, Request } from 'express';
import {
  ACCESS_TOKEN_COOKIE,
  accessTokenCookieOptions,
} from './auth-cookie.js';
import { randomBytes } from 'node:crypto';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private getFrontendUrl(): string {
    if (process.env.NODE_ENV === 'development') return 'http://localhost:5173';
    return process.env.PUBLIC_URL || 'https://localhost:8443';
  }

  /** Creates a new account and sets the HTTP-only access token cookie. */
  @Post('register')
  async register(
    @Body() data: RegisterDto,
    @Res({ passthrough: true }) res: Response
  ) {
    const token = await this.authService.register(data);

    res.cookie(ACCESS_TOKEN_COOKIE, token, accessTokenCookieOptions());

    return {
      message: 'Registration successful',
    };
  }

  /** Authenticates credentials and sets the HTTP-only access token cookie. */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() data: LoginDto,
    @Res({ passthrough: true }) res: Response
  ) {
    const token = await this.authService.login(data);

    res.cookie(ACCESS_TOKEN_COOKIE, token, accessTokenCookieOptions());

    return {
      message: 'Login successful',
    };
  }

  /** Returns the currently authenticated user from the access token cookie, or null. */
  @Get('session')
  session(@Req() req: Request) {
    return this.authService.getSession(req.cookies?.access_token);
  }

  /** Clears the access token cookie to end the current session. */
  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(ACCESS_TOKEN_COOKIE, { path: '/' });

    return {
      message: 'Logout successful',
    };
  }

  /** Sets a CSRF state cookie and redirects the user to Google OAuth consent. */
  @Get('google')
  googleLogin(@Req() req: Request, @Res() res: Response) {
    const frontendUrl = this.getFrontendUrl();

    // Google only redirects to the registered URL (PUBLIC_URL or localhost);
    // redirect other hosts there first so the OAuth state cookie is stored on
    // the same host as the callback.
    if (req.hostname !== new URL(frontendUrl).hostname) {
      return res.redirect(`${frontendUrl}/api/auth/google`);
    }

    const callbackUrl = `${frontendUrl}/api/auth/google/callback`;

    // Random CSRF token echoed back by Google; must match the cookie on callback.
    const state = randomBytes(16).toString('hex');
    res.cookie('oauth_state', state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 5 * 60 * 1000,
      path: '/api/auth/google',
    });

    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'consent',
      state,
    });

    const googleUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    return res.redirect(googleUrl);
  }

  /** Validates the OAuth state, exchanges the Google code for a session cookie, and redirects. */
  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Req() req: Request,
    @Res() res: Response
  ) {
    const frontendUrl = this.getFrontendUrl();
    const callbackUrl = `${frontendUrl}/api/auth/google/callback`;
    const loginErrorUrl = `${frontendUrl}/login?error=oauth`;

    // Consume the one-time state cookie before validating.
    const expectedState = req.cookies?.oauth_state;
    res.clearCookie('oauth_state', { path: '/api/auth/google' });

    // Reject if the user cancelled (no code) or the CSRF state does not match.
    if (!code || !state || !expectedState || state !== expectedState) {
      return res.redirect(loginErrorUrl);
    }

    try {
      const token = await this.authService.googleLogin(code, callbackUrl);

      res.cookie(ACCESS_TOKEN_COOKIE, token, accessTokenCookieOptions());

      return res.redirect(`${frontendUrl}/lobby`);
    } catch {
      return res.redirect(loginErrorUrl);
    }
  }
}
