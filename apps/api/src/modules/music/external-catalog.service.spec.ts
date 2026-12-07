import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../database/prisma.service.js';
import { MusicBrainzClient } from './musicbrainz.client.js';
import { ExternalCatalogService } from './external-catalog.service.js';

describe('ExternalCatalogService', () => {
  let service: ExternalCatalogService;

  const artistId = '11111111-1111-4111-8111-111111111111';
  const trackId = '22222222-2222-4222-8222-222222222222';

  const artistFind = vi.fn();
  const artistUpsert = vi.fn();
  const trackFind = vi.fn();
  const trackUpsert = vi.fn();

  const getArtist = vi.fn();
  const getTrack = vi.fn();
  const search = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();

    artistFind.mockResolvedValue(null);
    trackFind.mockResolvedValue(null);

    artistUpsert.mockResolvedValue({
      id: 'local-artist-id',
      name: 'Yeat',
      musicbrainzId: artistId,
      imageUrl: null,
    });

    getArtist.mockResolvedValue({
      mbid: artistId,
      name: 'Yeat',
      description: null,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ExternalCatalogService,
        {
          provide: PrismaService,
          useValue: {
            artist: {
              findUnique: artistFind,
              upsert: artistUpsert,
            },
            track: {
              findUnique: trackFind,
              upsert: trackUpsert,
            },
          },
        },
        {
          provide: MusicBrainzClient,
          useValue: {
            getArtist,
            getTrack,
            search,
          },
        },
      ],
    }).compile();

    service = moduleRef.get(ExternalCatalogService);
  });

  it('imports a new artist using its MBID', async () => {
    await service.importItem({
      type: 'artist',
      mbid: artistId,
    });

    expect(getArtist).toHaveBeenCalledWith(artistId);

    expect(artistUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { musicbrainzId: artistId },
        create: {
          musicbrainzId: artistId,
          name: 'Yeat',
          normalizedName: 'yeat',
        },
      }),
    );
  });

  it('reuses an existing artist', async () => {
    const existing = {
      id: 'existing-id',
      musicbrainzId: artistId,
      name: 'Yeat',
    };

    artistFind.mockResolvedValue(existing);

    expect(
      await service.importItem({
        type: 'artist',
        mbid: artistId,
      }),
    ).toEqual(existing);

    expect(getArtist).not.toHaveBeenCalled();
    expect(artistUpsert).not.toHaveBeenCalled();
  });

  it('imports a track with its primary artist', async () => {
    getTrack.mockResolvedValue({
      mbid: trackId,
      title: 'Test Song',
      durationMs: 180000,
      description: null,
      artist: {
        mbid: artistId,
        name: 'Yeat',
      },
    });

    trackUpsert.mockResolvedValue({
      id: 'local-track-id',
      title: 'Test Song',
    });

    await service.importItem({
      type: 'track',
      mbid: trackId,
    });

    expect(trackUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          musicbrainzId: trackId,
        },
        create: {
          musicbrainzId: trackId,
          title: 'Test Song',
          normalizedTitle: 'test song',
          durationMs: 180000,
          artistId: 'local-artist-id',
        },
      }),
    );
  });

  it('reuses an existing track', async () => {
    const existing = {
      id: 'existing-track',
      musicbrainzId: trackId,
    };

    trackFind.mockResolvedValue(existing);

    expect(
      await service.importItem({
        type: 'track',
        mbid: trackId,
      }),
    ).toEqual(existing);

    expect(getTrack).not.toHaveBeenCalled();
  });

  it('maps track searches to MusicBrainz recordings', async () => {
    await service.search({
      type: 'track',
      q: 'Yeat',
      page: 1,
    });

    expect(search).toHaveBeenCalledWith(
      'recording',
      'Yeat',
      1,
    );
  });

  it('does not write to the database during search', async () => {
    await service.search({
      type: 'artist',
      q: 'Yeat',
      page: 1,
    });

    expect(artistUpsert).not.toHaveBeenCalled();
    expect(trackUpsert).not.toHaveBeenCalled();
  });
});