import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { TokenCipherService } from '../token-cipher.service.js';
import { SpotifyClient } from './spotify.client.js';
import { SpotifyController } from './spotify.controller.js';
import { SpotifyService } from './spotify.service.js';

@Module({
  imports: [AuthModule],
  controllers: [SpotifyController],
  providers: [
    SpotifyClient,
    SpotifyService,
    TokenCipherService,
  ],
  exports: [SpotifyService],
})
export class SpotifyModule {}