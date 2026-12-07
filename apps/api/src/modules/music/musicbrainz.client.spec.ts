import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { MusicBrainzClient } from './musicbrainz.client.js';

describe('MusicBrainzClient', () => {
  let client: MusicBrainzClient;

  const fetchMock = vi.fn();

  const artistId =
    '11111111-1111-4111-8111-111111111111';

  const trackId =
    '22222222-2222-4222-8222-222222222222';

  function respond(data: unknown) {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(data), {
        status: 200,
      }),
    );
  }

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);

    client = new MusicBrainzClient();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('searches and maps artists', async () => {
    respond({
      count: 1,
      offset: 0,
      artists: [{
        id: artistId,
        name: 'Yeat',
        country: 'US',
      }],
    });

    const result = await client.search(
      'artist',
      'Yeat',
    );

    expect(result.items).toEqual([{
      mbid: artistId,
      name: 'Yeat',
      description: 'US',
    }]);
  });

  it('maps recordings and artist credits', async () => {
    respond({
      count: 1,
      offset: 0,
      recordings: [{
        id: trackId,
        title: 'Test song',
        length: 180000,
        'artist-credit': [{
          name: 'Test artist',
          artist: {
            id: artistId,
            name: 'Test artist',
          },
        }],
      }],
    });

    const result = await client.search(
      'recording',
      'Test song',
    );

    expect(result.items).toEqual([{
      mbid: trackId,
      title: 'Test song',
      durationMs: 180000,
      description: null,
      artist: {
        mbid: artistId,
        name: 'Test artist',
      },
    }]);
  });

  it('returns pagination metadata', async () => {
    respond({
      count: 25,
      offset: 0,
      artists: [],
    });

    const result = await client.search(
      'artist',
      'Yeat',
    );

    expect(result.meta).toEqual({
      page: 1,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNextPage: true,
    });
  });

  it('caches identical search requests', async () => {
    respond({
      count: 0,
      offset: 0,
      artists: [],
    });

    await client.search('artist', 'Yeat');
    await client.search('artist', 'Yeat');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid external identifiers', async () => {
    await expect(
      client.getArtist('invalid'),
    ).rejects.toMatchObject({
      status: 400,
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('handles external service failures', async () => {
    fetchMock.mockResolvedValue(
      new Response(null, { status: 503 }),
    );

    await expect(
      client.search('artist', 'Yeat'),
    ).rejects.toMatchObject({
      status: 503,
    });
  });

  it('looks up artists using their MBID', async () => {
    respond({
      id: artistId,
      name: 'Test artist',
    });

    expect(
      await client.getArtist(artistId),
    ).toEqual({
      mbid: artistId,
      name: 'Test artist',
      description: null,
    });
  });

  it('skips recordings without artist credits', async () => {
    respond({
      count: 1,
      offset: 0,
      recordings: [{
        id: trackId,
        title: 'Unknown recording',
      }],
    });

    const result = await client.search(
      'recording',
      'Unknown recording',
    );

    expect(result.items).toEqual([]);
  });
});