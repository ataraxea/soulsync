import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { getBlockedUserIds } from '../../common/social/social.utils.js';
import { paginate } from '../../common/social/pagination.dto.js';
import { calculateCompatibility } from '../compatibility/engine/compatibility.engine.js';
import { sharedPreferences } from '../compatibility/engine/similarity.js';
import type { MusicTaste } from '../compatibility/engine/compatibility.types.js';
import type {
  DiscoverySearchDto,
  RecommendationsDto,
} from './dto/discovery.dto.js';
import { recommendationScore } from './recommendation.utils.js';

const MAX_CANDIDATES = 200;

const userSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
} as const;

const tasteSelect = {
  artists: {
    select: {
      artistId: true,
      weight: true,
    },
  },
  tracks: {
    select: {
      trackId: true,
      weight: true,
    },
  },
  genres: {
    select: {
      genreId: true,
      weight: true,
    },
  },
} as const;

type TasteProfile = Prisma.MusicProfileGetPayload<{
  select: typeof tasteSelect;
}>;

function toTaste(profile: TasteProfile): MusicTaste {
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

@Injectable()
export class DiscoveryService {
  constructor(private readonly prisma: PrismaService) {}

  async search(userId: string, query: DiscoverySearchDto) {
    const blockedIds = await getBlockedUserIds(
      this.prisma,
      userId,
    );

    const where: Prisma.UserWhereInput = {
      isPublic: true,
      id: {
        notIn: [userId, ...blockedIds],
      },
    };

    if (query.q) {
      where.OR = [
        {
          username: {
            contains: query.q,
            mode: 'insensitive',
          },
        },
        {
          displayName: {
            contains: query.q,
            mode: 'insensitive',
          },
        },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: [
          { username: 'asc' },
          { id: 'asc' },
        ],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return paginate(
      items,
      total,
      query.page,
      query.limit,
    );
  }

  async recommendations(
    userId: string,
    query: RecommendationsDto,
  ) {
    const ownProfile = await this.prisma.musicProfile.findUnique({
      where: { userId },
      select: tasteSelect,
    });

    if (!ownProfile) {
      throw new NotFoundException('Music profile not found');
    }

    const ownTaste = toTaste(ownProfile);

    const relationships = await this.prisma.friendship.findMany({
      where: {
        status: {
          in: ['ACCEPTED', 'PENDING', 'BLOCKED'],
        },
        OR: [
          { senderId: userId },
          { receiverId: userId },
        ],
      },
      select: {
        senderId: true,
        receiverId: true,
      },
    });

    const excludedIds = [
      userId,
      ...relationships.map((relation) =>
        relation.senderId === userId
          ? relation.receiverId
          : relation.senderId,
      ),
    ];

    const candidates = await this.prisma.user.findMany({
      where: {
        isPublic: true,
        id: { notIn: excludedIds },
        musicProfile: {
          is: {
            OR: [
              { artists: { some: { weight: { gt: 0 } } } },
              { tracks: { some: { weight: { gt: 0 } } } },
              { genres: { some: { weight: { gt: 0 } } } },
            ],
          },
        },
      },
      select: {
        ...userSelect,
        musicProfile: {
          select: tasteSelect,
        },
      },
      orderBy: [
        { createdAt: 'desc' },
        { id: 'asc' },
      ],
      take: MAX_CANDIDATES + 1,
    });

    const ranked = candidates
      .slice(0, MAX_CANDIDATES)
      .flatMap((candidate) => {
        if (!candidate.musicProfile) {
          return [];
        }

        const taste = toTaste(candidate.musicProfile);

        const result = calculateCompatibility(
          ownTaste,
          taste,
        );

        if (
          !result.available ||
          result.score < query.minScore ||
          result.confidence < query.minConfidence
        ) {
          return [];
        }

        const user = {
          id: candidate.id,
          username: candidate.username,
          displayName: candidate.displayName,
          avatarUrl: candidate.avatarUrl,
          bio: candidate.bio,
        };

        return [{
          user,
          ...result,
          recommendationScore: recommendationScore(
            result.score,
            result.confidence,
          ),
          sharedCounts: {
            artists: sharedPreferences(
              ownTaste.artists,
              taste.artists,
            ).length,
            tracks: sharedPreferences(
              ownTaste.tracks,
              taste.tracks,
            ).length,
            genres: sharedPreferences(
              ownTaste.genres,
              taste.genres,
            ).length,
          },
        }];
      });

    ranked.sort(
      (a, b) =>
        b.recommendationScore - a.recommendationScore ||
        b.score - a.score ||
        a.user.id.localeCompare(b.user.id),
    );

    const offset = (query.page - 1) * query.limit;

    return {
      ...paginate(
        ranked.slice(offset, offset + query.limit),
        ranked.length,
        query.page,
        query.limit,
      ),
      candidateLimit: MAX_CANDIDATES,
      candidatePoolTruncated: candidates.length > MAX_CANDIDATES,
    };
  }
}