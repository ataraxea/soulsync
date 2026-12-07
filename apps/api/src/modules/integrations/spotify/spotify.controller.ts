import { ConfigService } from '@nestjs/config';
import { createSpotifyRedirect } from './spotify-redirect.js';
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Redirect,
  Logger,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { SpotifyService } from './spotify.service.js';
import {
  ConfirmSpotifyDto,
  SpotifySearchDto,
  SpotifyTopDto,
} from './spotify.dto.js';

@ApiTags('Spotify Integration')
@Controller('integrations/spotify')
export class SpotifyController {
  private readonly logger = new Logger(SpotifyController.name);

  constructor(
    private readonly spotify: SpotifyService,
    private readonly config: ConfigService,
  ) {}

  @Header('Cache-Control', 'no-store')
  @Post('connect')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Start Spotify OAuth connection' })
  connect(@CurrentUser() user: AuthenticatedUser) {
    return this.spotify.connect(user.id);
  }

  @Header('Cache-Control', 'no-store')
  @Get('callback')
  @Header('Referrer-Policy', 'no-referrer')
  @ApiOperation({ summary: 'Handle Spotify authorization callback' })
  @Redirect()
  async callback(
    @Query('state') state: string,
    @Query('code') code?: string,
    @Query('error') error?: string,
  ) {
    const frontendUrl = this.config.getOrThrow<string>(
      'FRONTEND_URL',
    );

    try {
      const result = await this.spotify.callback(
        state,
        code,
        error,
      );

      return createSpotifyRedirect(frontendUrl, {
        ticket: result.ticket,
      });
    } catch (failure) {
      this.logger.warn(
        'Spotify OAuth callback failed: ' +
        (failure instanceof Error
          ? failure.name
          : 'UnknownError'),
      );

      return createSpotifyRedirect(frontendUrl, {
        error: error === 'access_denied'
          ? 'access_denied'
          : 'connection_failed',
      });
    }
  }

  @Header('Cache-Control', 'no-store')
  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Confirm Spotify account connection' })
  confirm(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ConfirmSpotifyDto,
  ) {
    return this.spotify.confirm(user.id, dto.ticket);
  }

  @Header('Cache-Control', 'no-store')
  @Get('status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Spotify connection status' })
  status(@CurrentUser() user: AuthenticatedUser) {
    return this.spotify.status(user.id);
  }

  @Header('Cache-Control', 'no-store')
  @Delete('disconnect')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Disconnect Spotify account' })
  disconnect(@CurrentUser() user: AuthenticatedUser) {
    return this.spotify.disconnect(user.id);
  }

  @Header('Cache-Control', 'no-store')
  @Get('playback')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Spotify track and embed URL' })
  playback(
    @CurrentUser() user: AuthenticatedUser,
    @Query('trackId') trackId: string,
  ) {
    return this.spotify.playback(user.id, trackId);
  }

  @Header('Cache-Control', 'no-store')
  @Get('search')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Search Spotify artists, tracks and albums' })
  search(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: SpotifySearchDto,
  ) {
    return this.spotify.search(user.id, query);
  }

  @Header('Cache-Control', 'no-store')
  @Get('top/tracks')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my Spotify top tracks' })
  topTracks(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: SpotifyTopDto,
  ) {
    return this.spotify.top(user.id, 'tracks', query);
  }

  @Header('Cache-Control', 'no-store')
  @Get('top/artists')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my Spotify top artists' })
  topArtists(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: SpotifyTopDto,
  ) {
    return this.spotify.top(user.id, 'artists', query);
  }
}