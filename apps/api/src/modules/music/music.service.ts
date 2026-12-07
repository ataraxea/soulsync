import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { SearchMusicDto } from './dto/search-music.dto.js';

@Injectable()
export class MusicService {
  constructor(private readonly prisma: PrismaService) {}

  private pagination(query: SearchMusicDto) {
    return {
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    };
  }

  private paginate<T>(
    items: T[],
    total: number,
    query: SearchMusicDto,
  ) {
    return {
      items,
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
        hasNextPage: query.page * query.limit < total,
      },
    };
  }

  async findArtists(query: SearchMusicDto) {
    const search = query.q?.trim();

    const where: Prisma.ArtistWhereInput = search
      ? {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        }
      : {};

    const [items, total] = await this.prisma.$transaction([
      this.prisma.artist.findMany({
        where,
        ...this.pagination(query),
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          name: true,
          musicbrainzId: true,
          imageUrl: true,
          genres: {
            select: {
              genre: true,
            },
          },
        },
      }),
      this.prisma.artist.count({ where }),
    ]);

    return this.paginate(items, total, query);
  }

  async findTracks(query: SearchMusicDto) {
    const search = query.q?.trim();

    const where: Prisma.TrackWhereInput = search
      ? {
          OR: [
            {
              title: {
                contains: search,
                mode: 'insensitive',
              },
            },
            {
              artist: {
                name: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            },
          ],
        }
      : {};

    const [items, total] = await this.prisma.$transaction([
      this.prisma.track.findMany({
        where,
        ...this.pagination(query),
        orderBy: [{ title: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          title: true,
          musicbrainzId: true,
          album: true,
          durationMs: true,
          imageUrl: true,
          artist: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
            },
          },
        },
      }),
      this.prisma.track.count({ where }),
    ]);

    return this.paginate(items, total, query);
  }

  async findGenres(query: SearchMusicDto) {
    const search = query.q?.trim();

    const where: Prisma.GenreWhereInput = search
      ? {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        }
      : {};

    const [items, total] = await this.prisma.$transaction([
      this.prisma.genre.findMany({
        where,
        ...this.pagination(query),
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.genre.count({ where }),
    ]);

    return this.paginate(items, total, query);
  }
}