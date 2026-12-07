import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { UpdatePreferencesDto } from './dto/update-preferences.dto.js';

type PreferenceKind = 'artists' | 'tracks' | 'genres';

const profileSelect = {
  id: true,
  source: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
    },
  },
  artists: {
    orderBy: [
      { rank: 'asc' },
      { artistId: 'asc' },
    ],
    select: {
      weight: true,
      rank: true,
      artist: {
        select: {
          id: true,
          name: true,
          imageUrl: true,
        },
      },
    },
  },
  tracks: {
    orderBy: [
      { rank: 'asc' },
      { trackId: 'asc' },
    ],
    select: {
      weight: true,
      rank: true,
      track: {
        select: {
          id: true,
          title: true,
          album: true,
          durationMs: true,
          imageUrl: true,
          artist: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  },
  genres: {
    orderBy: [
      { weight: 'desc' },
      { genreId: 'asc' },
    ],
    select: {
      weight: true,
      genre: true,
    },
  },
} satisfies Prisma.MusicProfileSelect;

@Injectable()
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const profile = await this.prisma.musicProfile.findUnique({
      where: { userId },
      select: profileSelect,
    });

    if (!profile) {
      throw new NotFoundException('Music profile not found');
    }

    return profile;
  }

  async getPublicProfile(username: string) {
    const profile = await this.prisma.musicProfile.findFirst({
      where: {
        user: {
          username: username.toLowerCase(),
          isPublic: true,
        },
      },
      select: profileSelect,
    });

    if (!profile) {
      throw new NotFoundException('Music profile not found');
    }

    return profile;
  }

  async updatePreferences(
    userId: string,
    kind: PreferenceKind,
    dto: UpdatePreferencesDto,
  ) {
    const items = dto.items.map((item) => ({
      weight: item.weight,
      id: item.id.toLowerCase(),
    }));

    const ids = items.map((item) => item.id);

    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.musicProfile.findUnique({
        where: { userId },
        select: { id: true },
      });

      if (!existing) {
        throw new NotFoundException('Music profile not found');
      }

      let count: number;

      switch (kind) {
        case 'artists':
          count = await tx.artist.count({
            where: { id: { in: ids } },
          });
          break;
        case 'tracks':
          count = await tx.track.count({
            where: { id: { in: ids } },
          });
          break;
        case 'genres':
          count = await tx.genre.count({
            where: { id: { in: ids } },
          });
          break;
      }

      if (count !== ids.length) {
        throw new BadRequestException(
          'One or more music items do not exist or are duplicated',
        );
      }

      const profile = await tx.musicProfile.update({
        where: { id: existing.id },
        data: {
          updatedAt: new Date(),
        },
        select: {
          id: true,
        },
      });

      switch (kind) {
        case 'artists':
          await tx.profileArtist.deleteMany({
            where: { profileId: profile.id },
          });

          if (items.length) {
            await tx.profileArtist.createMany({
              data: items.map((item, index) => ({
                profileId: profile.id,
                artistId: item.id,
                weight: item.weight,
                rank: index + 1,
              })),
            });
          }
          break;

        case 'tracks':
          await tx.profileTrack.deleteMany({
            where: { profileId: profile.id },
          });

          if (items.length) {
            await tx.profileTrack.createMany({
              data: items.map((item, index) => ({
                profileId: profile.id,
                trackId: item.id,
                weight: item.weight,
                rank: index + 1,
              })),
            });
          }
          break;

        case 'genres':
          await tx.profileGenre.deleteMany({
            where: { profileId: profile.id },
          });

          if (items.length) {
            await tx.profileGenre.createMany({
              data: items.map((item) => ({
                profileId: profile.id,
                genreId: item.id,
                weight: item.weight,
              })),
            });
          }
          break;
      }

      await tx.compatibility.deleteMany({
        where: {
          OR: [
            { firstUserId: userId },
            { secondUserId: userId },
          ],
        },
      });
    });

    return this.getMe(userId);
  }

  async getStats(userId: string) {
    const profile = await this.getMe(userId);

    const totalGenreWeight = profile.genres.reduce(
      (sum, item) => sum + item.weight,
      0,
    );

    const genreDistribution = profile.genres.map((item) => ({
      id: item.genre.id,
      name: item.genre.name,
      weight: item.weight,
      percentage:
        totalGenreWeight > 0
          ? Math.round((item.weight / totalGenreWeight) * 1000) / 10
          : 0,
    }));

    const counts = {
      artists: profile.artists.length,
      tracks: profile.tracks.length,
      genres: profile.genres.length,
    };

    const completedSections = Object.values(counts).filter(
      (count) => count > 0,
    ).length;

    return {
      user: profile.user,
      counts,
      topArtist: profile.artists[0]?.artist ?? null,
      topTrack: profile.tracks[0]?.track ?? null,
      topGenre:
        totalGenreWeight > 0
          ? profile.genres[0]?.genre ?? null
          : null,
      genreDistribution,
      profileCompletion: Math.round(
        (completedSections / 3) * 100,
      ),
      updatedAt: profile.updatedAt,
    };
  }
}