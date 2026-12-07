import { PlaylistsModule } from './modules/playlists/playlists.module.js';
import { DiscoveryModule } from './modules/discovery/discovery.module.js';
import { FriendsModule } from './modules/friends/friends.module.js';
import { CompatibilityModule } from './modules/compatibility/compatibility.module.js';
import { SpotifyModule } from './modules/integrations/spotify/spotify.module.js';
import { CacheModule } from './cache/cache.module.js';
import { ProfilesModule } from './modules/profiles/profiles.module.js';
import { MusicModule } from './modules/music/music.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import {
  ThrottlerGuard,
  ThrottlerModule,
} from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { AuthModule } from './modules/auth/auth.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
    }),

    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),

    DatabaseModule,
    PlaylistsModule,
    DiscoveryModule,
    FriendsModule,
    CompatibilityModule,
    SpotifyModule,
    CacheModule,
    HealthModule,
    AuthModule,
    ProfilesModule,
    MusicModule,
    UsersModule,
  ],

  controllers: [AppController],

  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}