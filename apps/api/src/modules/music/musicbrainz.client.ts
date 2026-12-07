import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';

interface MusicBrainzArtist {
  id: string;
  name: string;
  disambiguation?: string;
  country?: string;
}

interface MusicBrainzRecording {
  id: string;
  title: string;
  length?: number;
  disambiguation?: string;
  'artist-credit'?: {
    name: string;
    artist: MusicBrainzArtist;
  }[];
}

interface MusicBrainzSearchResponse {
  count: number;
  offset: number;
  artists?: MusicBrainzArtist[];
  recordings?: MusicBrainzRecording[];
}

export interface ExternalArtist {
  mbid: string;
  name: string;
  description: string | null;
}

export interface ExternalTrack {
  mbid: string;
  title: string;
  durationMs: number | null;
  description: string | null;
  artist: {
    mbid: string;
    name: string;
  };
}

type SearchKind = 'artist' | 'recording';

@Injectable()
export class MusicBrainzClient {
  private readonly baseUrl =
    'https://musicbrainz.org/ws/2';

  private queue: Promise<void> = Promise.resolve();
  private nextRequestAt = 0;
  private queued = 0;

  private readonly cache = new Map<
    string,
    {
      expiresAt: number;
      value: unknown;
    }
  >();

  private async request<T>(
    path: string,
    params: Record<string, string>,
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}/${path}`);

    url.search = new URLSearchParams({
      ...params,
      fmt: 'json',
    }).toString();

    const key = url.toString();

    const cached = this.cache.get(key);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T;
    }

    if (this.queued >= 10) {
      throw new ServiceUnavailableException(
        'Music search is busy. Please try again.',
      );
    }

    this.queued++;

    const task = this.queue.then(async () => {
      const existing = this.cache.get(key);

      if (existing && existing.expiresAt > Date.now()) {
        return existing.value as T;
      }

      const delay = Math.max(
        0,
        this.nextRequestAt - Date.now(),
      );

      if (delay > 0) {
        await new Promise(resolve =>
          setTimeout(resolve, delay),
        );
      }

      this.nextRequestAt = Date.now() + 1100;

      try {
        const response = await fetch(url, {
          headers: {
            Accept: 'application/json',
            'User-Agent':
              'SoulSync/0.1.0 (https://github.com/ataraxea/soulsync)',
          },
          signal: AbortSignal.timeout(8000),
        });

        if (!response.ok) {
          throw new ServiceUnavailableException(
            'MusicBrainz is temporarily unavailable',
          );
        }

        const data = await response.json() as T;

        if (this.cache.size >= 300) {
          const oldest = this.cache.keys().next().value;

          if (oldest !== undefined) {
            this.cache.delete(oldest);
          }
        }

        this.cache.set(key, {
          expiresAt: Date.now() + 300000,
          value: data,
        });

        return data;
      } catch {
        throw new ServiceUnavailableException(
          'Music search is temporarily unavailable',
        );
      }
    });

    this.queue = task.then(
      () => undefined,
      () => undefined,
    );

    try {
      return await task;
    } finally {
      this.queued--;
    }
  }

  private escapeQuery(query: string) {
    return query.replace(
      /[+\-&|!(){}[\]^"~*?:\\/]/g,
      '\\$&',
    );
  }

  private validateMbid(mbid: string) {
    if (
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(mbid)
    ) {
      throw new BadRequestException(
        'Invalid MusicBrainz identifier',
      );
    }
  }

  private mapArtist(
    artist: MusicBrainzArtist,
  ): ExternalArtist {
    return {
      mbid: artist.id,
      name: artist.name,
      description:
        artist.disambiguation ||
        artist.country ||
        null,
    };
  }

  private mapTrack(
    recording: MusicBrainzRecording,
  ): ExternalTrack | null {
    const artist = recording['artist-credit']?.[0]?.artist;

    if (!artist?.id || !artist.name) {
      return null;
    }

    return {
      mbid: recording.id,
      title: recording.title,
      durationMs: recording.length ?? null,
      description: recording.disambiguation ?? null,
      artist: {
        mbid: artist.id,
        name: artist.name,
      },
    };
  }

  async search(
    kind: SearchKind,
    query: string,
    page = 1,
  ) {
    const limit = 10;
    const escaped = this.escapeQuery(query.trim());

    const expression = kind === 'artist'
      ? `artist:(${escaped})`
      : `recording:(${escaped}) OR artistname:(${escaped})`;

    const result =
      await this.request<MusicBrainzSearchResponse>(
        kind,
        {
          query: expression,
          limit: String(limit),
          offset: String((page - 1) * limit),
        },
      );

    const items = kind === 'artist'
      ? (result.artists ?? []).map(
          artist => this.mapArtist(artist),
        )
      : (result.recordings ?? [])
          .map(recording => this.mapTrack(recording))
          .filter(track => track !== null);

    return {
      items,
      meta: {
        page,
        limit,
        total: result.count,
        totalPages: Math.ceil(result.count / limit),
        hasNextPage: page * limit < result.count,
      },
    };
  }

  async getArtist(mbid: string) {
    this.validateMbid(mbid);

    const artist =
      await this.request<MusicBrainzArtist>(
        `artist/${mbid}`,
        {},
      );

    return this.mapArtist(artist);
  }

  async getTrack(mbid: string) {
    this.validateMbid(mbid);

    const recording =
      await this.request<MusicBrainzRecording>(
        `recording/${mbid}`,
        { inc: 'artist-credits' },
      );

    const track = this.mapTrack(recording);

    if (!track) {
      throw new BadRequestException(
        'Recording has no supported artist credit',
      );
    }

    return track;
  }
}