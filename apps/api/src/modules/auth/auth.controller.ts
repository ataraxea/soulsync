import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type {
  CookieOptions,
  Request,
  Response,
} from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import type {
  AuthenticatedUser,
  AuthResult,
} from './auth.types.js';
import {
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
  REFRESH_TOKEN_TTL_MS,
} from './auth.constants.js';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Register a new account' })
  async register(
    @Body() dto: RegisterDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.validateOrigin(request);

    const result = await this.auth.register(
      dto,
      request.get('user-agent'),
    );

    return this.sendAuthResult(response, result);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Log in to SoulSync' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.validateOrigin(request);

    const result = await this.auth.login(
      dto,
      request.get('user-agent'),
    );

    return this.sendAuthResult(response, result);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Rotate refresh token' })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.validateOrigin(request);

    const token = this.getRefreshToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing refresh token');
    }

    const result = await this.auth.refresh(
      token,
      request.get('user-agent'),
    );

    return this.sendAuthResult(response, result);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke the current refresh session' })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    this.validateOrigin(request);

    const token = this.getRefreshToken(request);

    if (token) {
      await this.auth.logout(token);
    }

    response.clearCookie(
      REFRESH_COOKIE_NAME,
      this.cookieOptions(),
    );
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke all refresh sessions' })
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.logoutAll(user.id);

    response.clearCookie(
      REFRESH_COOKIE_NAME,
      this.cookieOptions(),
    );
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user' })
  async me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.me(user.id);
  }

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.get('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: REFRESH_COOKIE_PATH,
    };
  }

  private getRefreshToken(request: Request): string | undefined {
    const token: unknown = request.cookies?.[REFRESH_COOKIE_NAME];

    return typeof token === 'string' &&
      /^[A-Za-z0-9_-]{64}$/.test(token)
      ? token
      : undefined;
  }

  private validateOrigin(request: Request): void {
    const origin = request.get('origin');

    const frontend = this.config.get<string>(
      'FRONTEND_URL',
      'http://localhost:3000',
    );

    const developmentApi =
      this.config.get('NODE_ENV') !== 'production'
        ? `http://localhost:${this.config.get('PORT', 4000)}`
        : undefined;

    if (
      origin &&
      origin !== frontend &&
      origin !== developmentApi
    ) {
      throw new ForbiddenException('Invalid request origin');
    }
  }

  private sendAuthResult(
    response: Response,
    result: AuthResult,
  ) {
    response.setHeader('Cache-Control', 'no-store');

    response.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshToken,
      {
        ...this.cookieOptions(),
        maxAge: REFRESH_TOKEN_TTL_MS,
      },
    );

    return {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      tokenType: result.tokenType,
      user: result.user,
    };
  }
}