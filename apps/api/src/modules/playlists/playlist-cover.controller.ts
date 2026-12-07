import {
  Controller,
  Delete,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import type { UploadedAvatar } from '../users/avatar.types.js';
import { PlaylistCoverService } from './playlist-cover.service.js';

@ApiTags('Playlist Covers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('playlists/:id/cover')
export class PlaylistCoverController {
  constructor(private readonly covers: PlaylistCoverService) {}

  @Post()
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseInterceptors(FileInterceptor('cover', {
    limits: {
      fileSize: 5 * 1024 * 1024,
      files: 1,
    },
  }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        cover: { type: 'string', format: 'binary' },
      },
    },
  })
  upload(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedAvatar,
  ) {
    return this.covers.upload(user.id, id, file);
  }

  @Delete()
  @Header('Cache-Control', 'no-store')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.covers.remove(user.id, id);
  }
}