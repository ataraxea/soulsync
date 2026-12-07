import { PlaylistCoverService } from './playlist-cover.service.js';
import { PlaylistCoverController } from './playlist-cover.controller.js';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PlaylistsController } from './playlists.controller.js';
import { PlaylistsService } from './playlists.service.js';

@Module({
  imports: [AuthModule],
  controllers: [PlaylistsController, PlaylistCoverController],
  providers: [PlaylistsService, PlaylistCoverService],
  exports: [PlaylistsService],
})
export class PlaylistsModule {}