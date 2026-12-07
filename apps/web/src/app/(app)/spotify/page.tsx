'use client';

import { useState } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  ArrowUpRight,
  AudioLines,
  Disc3,
  Headphones,
  Music2,
  Search,
  Settings2,
  X,
} from 'lucide-react';
import { api, jsonBody } from '@/lib/api';
import type { SpotifyStatus } from '@/lib/types';
import type {
  MusicTrack,
  MusicArtist,
  SpotifyPage,
  SpotifySearchResponse,
  SpotifyAlbum,
  PlaybackItem,
  SearchType,
  TimeRange,
} from '@/lib/spotify-types';
import { TrackRow } from '@/components/music/track-row';
import { AlbumCard } from '@/components/music/album-card';
import { ArtistCard } from '@/components/music/artist-card';
import { SpotifyPlayer } from '@/components/music/spotify-player';

const searchTypes = [
  { id: 'track', label: 'Tracks', Icon: Music2 },
  { id: 'album', label: 'Albums', Icon: Disc3 },
  { id: 'artist', label: 'Artists', Icon: Headphones },
] as const;

const periods = [
  { id: 'short_term', label: '4 weeks' },
  { id: 'medium_term', label: '6 months' },
  { id: 'long_term', label: '1 year' },
] as const;

export default function MusicPage() {
  const client = useQueryClient();

  const [ticket, setTicket] = useState('');
  const [playing, setPlaying] = useState<PlaybackItem | null>(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [type, setType] = useState<SearchType>('track');
  const [page, setPage] = useState(0);
  const [period, setPeriod] = useState<TimeRange>('medium_term');
  const [topType, setTopType] = useState<'tracks' | 'albums' | 'artists'>('tracks');
  const [settings, setSettings] = useState(false);

  const status = useQuery({
    queryKey: ['spotify-status'],
    queryFn: () =>
      api<SpotifyStatus>('/integrations/spotify/status'),
  });

  const connected = status.data?.connected === true;

  const tracks = useQuery({
    queryKey: ['spotify-top-tracks', period],
    queryFn: () =>
      api<SpotifyPage<MusicTrack>>(
        `/integrations/spotify/top/tracks?limit=20&timeRange=${period}`,
      ),
    enabled: connected && !query && topType !== 'artists',
  });

  const artists = useQuery({
    queryKey: ['spotify-top-artists', period],
    queryFn: () =>
      api<SpotifyPage<MusicArtist>>(
        `/integrations/spotify/top/artists?limit=20&timeRange=${period}`,
      ),
    enabled: connected && !query && topType === 'artists',
  });

  const results = useQuery({
    queryKey: ['spotify-search', query, type, page],
    queryFn: () => {
      const params = new URLSearchParams({
        q: query,
        type,
        limit: '10',
        offset: String(page * 10),
      });

      return api<SpotifySearchResponse>(
        `/integrations/spotify/search?${params}`,
      );
    },
    enabled: connected && query.length >= 2,
  });

  const connect = useMutation({
    mutationFn: () =>
      api<{ authorizationUrl: string }>(
        '/integrations/spotify/connect',
        { method: 'POST' },
      ),
    onSuccess: result => {
      window.location.assign(result.authorizationUrl);
    },
  });

  const confirm = useMutation({
    mutationFn: () =>
      api('/integrations/spotify/confirm', {
        method: 'POST',
        body: jsonBody({ ticket: ticket.trim() }),
      }),
    onSuccess: async () => {
      setTicket('');
      await client.invalidateQueries({
        queryKey: ['spotify-status'],
      });
    },
  });

  const disconnect = useMutation({
    mutationFn: () =>
      api('/integrations/spotify/disconnect', {
        method: 'DELETE',
      }),
    onSuccess: async () => {
      setPlaying(null);
      setSearch('');
      setQuery('');

      client.removeQueries({ queryKey: ['spotify-top-tracks'] });
      client.removeQueries({ queryKey: ['spotify-top-artists'] });
      client.removeQueries({ queryKey: ['spotify-search'] });

      await client.invalidateQueries({
        queryKey: ['spotify-status'],
      });
    },
  });

  function playMusic(item: PlaybackItem) {
    setPlaying(item);

    requestAnimationFrame(() => {
      document.getElementById('spotify-player')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
    });
  }

  const favoriteAlbums = Array.from(
    new Map(
      (tracks.data?.items ?? [])
        .filter(track => track?.album?.id)
        .map(track => [
          track.album.id,
          track.album,
        ] as [string, SpotifyAlbum]),
    ).values(),
  );

  const resultPage =
    type === 'track'
      ? results.data?.tracks
      : type === 'album'
        ? results.data?.albums
        : results.data?.artists;

  const errors = [
    status.error,
    connect.error,
    confirm.error,
    disconnect.error,
  ].filter(Boolean);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[32px] bg-lime p-7 text-background md:p-12">
        <div className="absolute -bottom-28 -right-16 hidden size-[410px] rounded-full border-[45px] border-background/10 md:block" />

        <AudioLines
          size={250}
          strokeWidth={.65}
          className="absolute -right-6 top-8 hidden opacity-20 md:block"
        />

        <div className="relative z-10">
          <div className="ss-eyebrow flex items-center gap-2">
            <Music2 size={17} />
            Your sound / Your world
          </div>

          <h1 className="mt-5 max-w-3xl text-5xl font-bold leading-none md:text-7xl">
            Life sounds<br />better.
          </h1>

          <p className="mt-5 max-w-md font-medium opacity-70">
            Explore the songs you love and discover
            the soundtrack to your next connection.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-background/10 px-4 py-2 text-xs font-semibold">
              <span className={`size-2 rounded-full ${
                connected ? 'bg-green-800' : 'bg-background/40'
              }`} />
              {status.isPending
                ? 'Checking Spotify...'
                : connected
                  ? 'Spotify connected'
                  : 'Spotify not connected'}
            </span>

            {!connected && (
              <button
                disabled={!status.data?.configured || connect.isPending}
                onClick={() => connect.mutate()}
                className="inline-flex items-center gap-2 rounded-xl bg-background px-5 py-3 font-semibold text-white"
              >
                Connect Spotify <ArrowUpRight size={18} />
              </button>
            )}

            {connected && (
              <button
                onClick={() => setSettings(value => !value)}
                className="inline-flex items-center gap-2 rounded-xl bg-background px-5 py-3 text-sm font-semibold text-white"
              >
                <Settings2 size={17} /> Connection settings
              </button>
            )}
          </div>
        </div>
      </section>

      {errors.map((error, index) => (
        <p key={index} role="alert" className="text-sm text-red-300">
          {error?.message}
        </p>
      ))}

      {!connected && !status.isPending && (
        <section className="ss-panel p-6">
          <h2 className="text-2xl font-bold">Complete your connection</h2>

          <p className="my-4 text-sm text-muted">
            Authorize SoulSync in Spotify, copy your connection
            ticket and return here to confirm.
          </p>

          <div className="flex flex-wrap gap-3 sm:flex-nowrap">
            <input
              className="ss-input"
              type="password"
              aria-label="Spotify connection ticket"
              placeholder="Connection ticket"
              value={ticket}
              onChange={event => setTicket(event.target.value)}
            />

            <button
              className="ss-button"
              disabled={confirm.isPending || ticket.trim().length !== 43}
              onClick={() => confirm.mutate()}
            >
              Confirm
            </button>
          </div>
        </section>
      )}

      {connected && settings && (
        <section className="ss-panel p-6">
          <h2 className="text-2xl font-bold">Spotify account</h2>

          <p className="my-4 text-sm text-muted">
            Disconnecting removes your stored Spotify connection
            from SoulSync.
          </p>

          <button
            className="ss-button-secondary"
            disabled={disconnect.isPending}
            onClick={() => disconnect.mutate()}
          >
            Disconnect Spotify
          </button>

          <a
            href="https://www.spotify.com/account/apps/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 block text-sm text-muted hover:text-lime"
          >
            Manage Spotify app permissions
          </a>
        </section>
      )}

      {connected && (
        <>
          <section className="space-y-4">
            <form
              className="flex gap-2"
              onSubmit={event => {
                event.preventDefault();
                setQuery(search.trim());
                setPage(0);
              }}
            >
              <div className="relative min-w-0 flex-1">
                <Search
                  size={21}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />

                <input
                  className="ss-input ss-search-input min-h-14"
                  placeholder="What do you want to hear?"
                  aria-label="Search Spotify music"
                  value={search}
                  maxLength={100}
                  onChange={event => setSearch(event.target.value)}
                />
              </div>

              <button
                type="submit"
                className="ss-button"
                disabled={search.trim().length < 2}
              >
                Search
              </button>

              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  className="ss-button-secondary"
                  onClick={() => {
                    setSearch('');
                    setQuery('');
                    setPage(0);
                  }}
                >
                  <X size={19} />
                </button>
              )}
            </form>

            <div className="flex flex-wrap gap-2">
              {searchTypes.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  className={type === id
                    ? 'ss-button'
                    : 'ss-button-secondary'}
                  onClick={() => {
                    setType(id);
                    setTopType(
                      id === 'track'
                        ? 'tracks'
                        : id === 'album'
                          ? 'albums'
                          : 'artists',
                    );
                    setPage(0);
                  }}
                >
                  <Icon size={17} /> {label}
                </button>
              ))}
            </div>
          </section>

          {playing && (
            <SpotifyPlayer
              item={playing}
              onClose={() => setPlaying(null)}
            />
          )}

          {query ? (
            <section className="space-y-5">
              <div className="ss-eyebrow text-mint">
                Explore Spotify
              </div>

              <h2 className="text-3xl font-bold">
                Results for &quot;{query}&quot;
              </h2>

              {results.isPending && (
                <p className="text-muted">Finding your music...</p>
              )}

              {results.isError && (
                <p role="alert" className="text-red-300">
                  {results.error.message}
                </p>
              )}

              {type === 'track' && (
                <div className="space-y-2">
                  {results.data?.tracks?.items
                    .filter(track => track?.id)
                    .map((track, i) => (
                      <TrackRow
                        key={track.id}
                        track={track}
                        index={page * 10 + i}
                        onPlay={playMusic}
                      />
                    ))}
                </div>
              )}

              {type === 'album' && (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {results.data?.albums?.items
                    .filter(album => album?.id)
                    .map(album => (
                      <AlbumCard
                        key={album.id}
                        album={album}
                        onPlay={playMusic}
                      />
                    ))}
                </div>
              )}

              {type === 'artist' && (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {results.data?.artists?.items
                    .filter(artist => artist?.id)
                    .map(artist => (
                      <ArtistCard
                        key={artist.id}
                        artist={artist}
                      />
                    ))}
                </div>
              )}

              {results.isSuccess && !resultPage?.items.length && (
                <div className="ss-panel p-10 text-center text-muted">
                  Nothing found. Try a different search.
                </div>
              )}

              {resultPage && (
                <div className="flex items-center justify-between gap-3">
                  <button
                    className="ss-button-secondary"
                    disabled={page === 0 || results.isFetching}
                    onClick={() => setPage(value => value - 1)}
                  >
                    Previous
                  </button>

                  <span className="text-sm text-muted">
                    Page {page + 1}
                  </span>

                  <button
                    className="ss-button-secondary"
                    disabled={
                      !resultPage.next ||
                      page >= 100 ||
                      results.isFetching
                    }
                    onClick={() => setPage(value => value + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </section>
          ) : (
            <section className="space-y-5">
              <div className="ss-eyebrow text-pink">
                Your personal rotation
              </div>

              <div>
  <h2 className="text-4xl font-bold">
    {topType === 'tracks'
      ? 'On repeat.'
      : topType === 'albums'
        ? 'Albums from your favorite tracks.'
        : 'Your favorite artists.'}
  </h2>
  <p className="mt-2 text-sm text-muted">
    {topType === 'tracks'
      ? 'The songs you keep coming back to.'
      : topType === 'albums'
        ? 'Explore the albums behind your favorite songs.'
        : 'The voices behind your musical universe.'}
  </p>
</div>

              <div className="flex flex-wrap gap-2">
                {periods.map(item => (
                  <button
                    key={item.id}
                    onClick={() => setPeriod(item.id)}
                    className={`rounded-full px-4 py-2 text-sm font-medium ${
                      period === item.id
                        ? 'bg-mint text-background'
                        : 'bg-raised text-muted'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {topType === 'tracks' ? (
                <>
                  {tracks.isPending && (
                    <p className="text-muted">Loading your top tracks...</p>
                  )}

                  {tracks.isError && (
                    <p role="alert" className="text-red-300">
                      {tracks.error.message}
                    </p>
                  )}

                  <div className="space-y-2">
                    {tracks.data?.items
                      .filter(track => track?.id)
                      .map((track, index) => (
                        <TrackRow
                          key={track.id}
                          track={track}
                          index={index}
                          onPlay={playMusic}
                        />
                      ))}
                  </div>

                  {tracks.data?.items.length === 0 && (
                    <p className="text-muted">
                      No top tracks available for this period.
                    </p>
                  )}
                </>
              ) : topType === 'albums' ? (
                <>
                  {tracks.isPending && (
                    <p className="text-muted">
                      Loading albums...
                    </p>
                  )}

                  {tracks.isError && (
                    <p role="alert" className="text-red-300">
                      {tracks.error.message}
                    </p>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {favoriteAlbums.map(album => (
                      <AlbumCard
                        key={album.id}
                        album={album}
                        onPlay={playMusic}
                      />
                    ))}
                  </div>

                  {tracks.isSuccess && favoriteAlbums.length === 0 && (
                    <p className="text-muted">
                      No albums available yet.
                    </p>
                  )}
                </>
              ) : (
                <>
                  {artists.isPending && (
                    <p className="text-muted">Loading your top artists...</p>
                  )}

                  {artists.isError && (
                    <p role="alert" className="text-red-300">
                      {artists.error.message}
                    </p>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {artists.data?.items
                      .filter(artist => artist?.id)
                      .map(artist => (
                        <ArtistCard
                          key={artist.id}
                          artist={artist}
                        />
                      ))}
                  </div>

                  {artists.data?.items.length === 0 && (
                    <p className="text-muted">
                      No top artists available for this period.
                    </p>
                  )}
                </>
              )}
            </section>
          )}

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-muted">
            <span>Music and artwork provided by Spotify.</span>

            <a
              href="https://open.spotify.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#1ed760] hover:underline"
            >
              Open Spotify
            </a>
          </footer>
        </>
      )}
    </div>
  );
}