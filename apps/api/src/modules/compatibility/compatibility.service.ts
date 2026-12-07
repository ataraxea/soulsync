import {
  isBlocked,
  lockUserPair,
  getBlockedUserIds,
} from '../../common/social/social.utils.js';

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { calculateCompatibility } from './engine/compatibility.engine.js';
import { sharedPreferences } from './engine/similarity.js';
import type { MusicTaste } from './engine/compatibility.types.js';

const userSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} as const;

const profileInclude = {
  artists: {
    include: { artist: true },
  },
  tracks: {
    include: {
      track: {
        include: { artist: true },
      },
    },
  },
  genres: {
    include: { genre: true },
  },
} as const;

interface ProfilePreferences {
  artists: { artistId: string; weight: number }[];
  tracks: { trackId: string; weight: number }[];
  genres: { genreId: string; weight: number }[];
}

@Injectable()
export class CompatibilityService {
  constructor(private readonly prisma: PrismaService) {}

  private toTaste(profile: ProfilePreferences): MusicTaste {
    return {
      artists: profile.artists.map((item) => ({
        id: item.artistId,
        weight: item.weight,
      })),
      tracks: profile.tracks.map((item) => ({
        id: item.trackId,
        weight: item.weight,
      })),
      genres: profile.genres.map((item) => ({
        id: item.genreId,
        weight: item.weight,
      })),
    };
  }

  async compare(
    userId: string,
    username: string,
    includeDetails = false,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const target = await tx.user.findFirst({
        where: {
          username: username.trim().toLowerCase(),
          isPublic: true,
        },
        select: userSelect,
      });

      if (!target) {
        throw new NotFoundException('User not found');
      }

      if (target.id === userId) {
        throw new BadRequestException(
          'Cannot compare yourself with yourself',
        );
      }

      await lockUserPair(tx, userId, target.id);

      if (await isBlocked(tx, userId, target.id)) {
        throw new NotFoundException('User not found');
      }

      const visibleTarget = await tx.user.findFirst({
        where: {
          id: target.id,
          isPublic: true,
        },
        select: { id: true },
      });

      if (!visibleTarget) {
        throw new NotFoundException('User not found');
      }

      const [firstUserId, secondUserId] =
        [userId, target.id].sort();

      // Lock both profile rows in a deterministic order.
      // Preference updates also lock their profile row.
      await tx.$queryRaw`
        SELECT id
        FROM "MusicProfile"
        WHERE "userId" IN (
          ${firstUserId}::uuid,
          ${secondUserId}::uuid
        )
        ORDER BY "userId"
        FOR UPDATE
      `;

      const ownProfile = await tx.musicProfile.findUnique({
        where: { userId },
        include: profileInclude,
      });

      const targetProfile = await tx.musicProfile.findUnique({
        where: { userId: target.id },
        include: profileInclude,
      });

      if (!ownProfile || !targetProfile) {
        throw new NotFoundException('Music profile not found');
      }

      const firstTaste = this.toTaste(ownProfile);
      const secondTaste = this.toTaste(targetProfile);

      const result = calculateCompatibility(
        firstTaste,
        secondTaste,
      );

      const pair = {
        firstUserId,
        secondUserId,
      };

      const existing = await tx.compatibility.findUnique({
        where: {
          firstUserId_secondUserId: pair,
        },
      });

      let calculatedAt: Date | null = null;

      if (result.available) {
        const reusable =
          existing &&
          existing.algorithmVersion === result.algorithmVersion &&
          existing.calculatedAt >= ownProfile.updatedAt &&
          existing.calculatedAt >= targetProfile.updatedAt &&
          existing.score === result.score &&
          existing.artistScore === result.artistScore &&
          existing.genreScore === result.genreScore &&
          existing.trackScore === result.trackScore;

        if (reusable) {
          calculatedAt = existing.calculatedAt;
        } else {
          const values = {
            score: result.score,
            artistScore: result.artistScore,
            trackScore: result.trackScore,
            genreScore: result.genreScore,
            algorithmVersion: result.algorithmVersion,
            calculatedAt: new Date(),
          };

          const saved = await tx.compatibility.upsert({
            where: {
              firstUserId_secondUserId: pair,
            },
            create: {
              ...pair,
              ...values,
            },
            update: values,
          });

          calculatedAt = saved.calculatedAt;
        }
      } else if (existing) {
        await tx.compatibility.deleteMany({
          where: pair,
        });
      }

      const response = {
        user: target,
        ...result,
        calculatedAt,
      };

      if (!includeDetails) {
        return response;
      }

      const artists = new Map(
        ownProfile.artists.map((item) => [
          item.artistId,
          item.artist,
        ]),
      );

      const tracks = new Map(
        ownProfile.tracks.map((item) => [
          item.trackId,
          item.track,
        ]),
      );

      const genres = new Map(
        ownProfile.genres.map((item) => [
          item.genreId,
          item.genre,
        ]),
      );

      const sharedArtists = sharedPreferences(
        firstTaste.artists,
        secondTaste.artists,
      ).map((item) => ({
        ...item,
        name: artists.get(item.id)?.name ?? null,
        imageUrl: artists.get(item.id)?.imageUrl ?? null,
      }));

      const sharedTracks = sharedPreferences(
        firstTaste.tracks,
        secondTaste.tracks,
      ).map((item) => ({
        ...item,
        title: tracks.get(item.id)?.title ?? null,
        artist: tracks.get(item.id)?.artist.name ?? null,
        imageUrl: tracks.get(item.id)?.imageUrl ?? null,
      }));

      const sharedGenres = sharedPreferences(
        firstTaste.genres,
        secondTaste.genres,
      ).map((item) => ({
        ...item,
        name: genres.get(item.id)?.name ?? null,
      }));

      return {
        ...response,
        shared: {
          artists: sharedArtists,
          tracks: sharedTracks,
          genres: sharedGenres,
        },
        sharedCounts: {
          artists: sharedArtists.length,
          tracks: sharedTracks.length,
          genres: sharedGenres.length,
        },
      };
    });
  }

  async getMyMatches(userId: string, limit: number) {
    const blockedIds = await getBlockedUserIds(
      this.prisma,
      userId,
    );

    const matches = await this.prisma.compatibility.findMany({
      where: {
        OR: [
          {
            firstUserId: userId,
            secondUser: { isPublic: true, id: { notIn: blockedIds } },
          },
          {
            secondUserId: userId,
            firstUser: { isPublic: true, id: { notIn: blockedIds } },
          },
        ],
        algorithmVersion: '1.0',
      },
      include: {
        firstUser: { select: userSelect },
        secondUser: { select: userSelect },
      },
      orderBy: [
        { score: 'desc' },
        { calculatedAt: 'desc' },
        { id: 'asc' },
      ],
      take: limit,
    });

    return {
      items: matches.map((match) => ({
        user: match.firstUserId === userId
          ? match.secondUser
          : match.firstUser,
        score: match.score,
        artistScore: match.artistScore,
        trackScore: match.trackScore,
        genreScore: match.genreScore,
        calculatedAt: match.calculatedAt,
        algorithmVersion: match.algorithmVersion,
      })),
    };
  }
}