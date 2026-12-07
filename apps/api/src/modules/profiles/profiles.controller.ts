import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { UpdatePreferencesDto } from './dto/update-preferences.dto.js';
import { ProfilesService } from './profiles.service.js';

@ApiTags('Music Profiles')
@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my music profile' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.profiles.getMe(user.id);
  }

  @Get('me/stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my music statistics' })
  getStats(@CurrentUser() user: AuthenticatedUser) {
    return this.profiles.getStats(user.id);
  }

  @Put('me/artists')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Replace favorite artists' })
  updateArtists(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.profiles.updatePreferences(
      user.id,
      'artists',
      dto,
    );
  }

  @Put('me/tracks')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Replace favorite tracks' })
  updateTracks(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.profiles.updatePreferences(
      user.id,
      'tracks',
      dto,
    );
  }

  @Put('me/genres')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Replace favorite genres' })
  updateGenres(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.profiles.updatePreferences(
      user.id,
      'genres',
      dto,
    );
  }

  @Get(':username')
  @ApiOperation({ summary: 'Get a public music profile' })
  getPublicProfile(@Param('username') username: string) {
    return this.profiles.getPublicProfile(username);
  }
}