import { retryUniqueConflict } from './retry-unique-conflict.js';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { MusicBrainzClient } from './musicbrainz.client.js';
import type { ExternalArtist } from './musicbrainz.client.js';
import type {
  ExternalCatalogSearchDto,
  ImportCatalogItemDto,
} from './external-catalog.dto.js';

@Injectable()
export class ExternalCatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly musicbrainz: MusicBrainzClient,
  ) {}

  private normalize(value: string) {
    return value
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  search(query: ExternalCatalogSearchDto) {
    return this.musicbrainz.search(
      query.type === 'artist' ? 'artist' : 'recording',
      query.q,
      query.page,
    );
  }

  private saveArtist(artist: ExternalArtist) {
    return retryUniqueConflict(() => this.prisma.artist.upsert({
      where: {
        musicbrainzId: artist.mbid,
      },
      create: {
        musicbrainzId: artist.mbid,
        name: artist.name,
        normalizedName: this.normalize(artist.name),
      },
      update: {},
      select: {
        id: true,
        name: true,
        imageUrl: true,
        musicbrainzId: true,
      },
    }));
  }

  async importItem(dto: ImportCatalogItemDto) {
    if (dto.type === 'artist') {
      const existing = await this.prisma.artist.findUnique({
        where: { musicbrainzId: dto.mbid },
      });

      if (existing) return existing;

      const artist = await this.musicbrainz.getArtist(dto.mbid);

      return this.saveArtist(artist);
    }

    const existing = await this.prisma.track.findUnique({
      where: { musicbrainzId: dto.mbid },
      include: { artist: true },
    });

    if (existing) return existing;

    const track = await this.musicbrainz.getTrack(dto.mbid);

    const artist = await this.saveArtist({
      mbid: track.artist.mbid,
      name: track.artist.name,
      description: null,
    });

    return retryUniqueConflict(() => this.prisma.track.upsert({
      where: {
        musicbrainzId: track.mbid,
      },
      create: {
        musicbrainzId: track.mbid,
        title: track.title,
        normalizedTitle: this.normalize(track.title),
        durationMs: track.durationMs,
        artistId: artist.id,
      },
      update: {},
      include: {
        artist: true,
      },
    }));
  }
}