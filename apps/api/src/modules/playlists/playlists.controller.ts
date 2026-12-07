import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { PaginationDto } from '../../common/social/pagination.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import {
  AddPlaylistTrackDto,
  CreatePlaylistDto,
  ReorderPlaylistTracksDto,
  UpdatePlaylistDto,
} from './dto/playlist.dto.js';
import { PlaylistsService } from './playlists.service.js';

@ApiTags('Collaborative Playlists')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('playlists')
export class PlaylistsController {
  constructor(
    private readonly playlists: PlaylistsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a playlist' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePlaylistDto,
  ) {
    return this.playlists.create(user.id, dto);
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Get my collaborative playlists' })
  mine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationDto,
  ) {
    return this.playlists.listMine(user.id, query);
  }

  @Get('discover')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Discover public playlists' })
  discover(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationDto,
  ) {
    return this.playlists.discover(user.id, query);
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Get a playlist with permissions' })
  getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.playlists.getOne(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update playlist settings' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlaylistDto,
  ) {
    return this.playlists.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a playlist' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.playlists.remove(user.id, id);
  }

  @Post(':id/tracks')
  @ApiOperation({ summary: 'Add a track to a playlist' })
  addTrack(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddPlaylistTrackDto,
  ) {
    return this.playlists.addTrack(
      user.id,
      id,
      dto.trackId.toLowerCase(),
    );
  }

  @Delete(':id/tracks/:trackId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a playlist track' })
  removeTrack(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('trackId', ParseUUIDPipe) trackId: string,
  ) {
    return this.playlists.removeTrack(
      user.id,
      id,
      trackId.toLowerCase(),
    );
  }

  @Put(':id/tracks/order')
  @ApiOperation({ summary: 'Reorder playlist tracks' })
  reorder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReorderPlaylistTracksDto,
  ) {
    return this.playlists.reorder(
      user.id,
      id,
      dto.trackIds,
    );
  }

  @Post(':id/members/:userId')
  @ApiOperation({ summary: 'Add a friend as collaborator' })
  addMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetId: string,
  ) {
    return this.playlists.addMember(
      user.id,
      id,
      targetId.toLowerCase(),
    );
  }

  @Delete(':id/members/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove or leave playlist membership' })
  removeMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetId: string,
  ) {
    return this.playlists.removeMember(
      user.id,
      id,
      targetId.toLowerCase(),
    );
  }
}