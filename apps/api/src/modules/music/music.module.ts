import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { MusicController } from './music.controller.js';
import { MusicService } from './music.service.js';
import { MusicBrainzClient } from './musicbrainz.client.js';
import { ExternalCatalogService } from './external-catalog.service.js';
import { ExternalCatalogController } from './external-catalog.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [
    MusicController,
    ExternalCatalogController,
  ],
  providers: [
    MusicService,
    MusicBrainzClient,
    ExternalCatalogService,
  ],
  exports: [MusicService],
})
export class MusicModule {}