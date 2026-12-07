'use client';

import { ExternalLink, Play } from 'lucide-react';
import { Artwork } from './artwork';
import type { SpotifyAlbum, PlaybackItem } from '@/lib/spotify-types';

export function AlbumCard({
  album,
  onPlay,
}: {
  album: SpotifyAlbum;
  onPlay: (item: PlaybackItem) => void;
}) {
  const artist = album.artists.map(item => item.name).join(', ');

  return (
    <article className="ss-panel min-w-0 p-4 transition hover:border-white/20">
      <a
        href={`https://open.spotify.com/album/${album.id}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Artwork
          src={album.images?.[0]?.url}
          name={album.name}
          className="w-full"
        />
      </a>

      <h3 className="mt-4 truncate text-xl font-bold">
        {album.name}
      </h3>

      <p className="mt-1 truncate text-sm text-muted">
        {artist}
      </p>

      <p className="mt-2 text-xs text-muted">
        {album.release_date?.slice(0, 4) ?? ''}
        {album.total_tracks !== undefined
          ? ` · ${album.total_tracks} tracks`
          : ''}
      </p>

      <div className="mt-5 flex items-center justify-between gap-3">
        <button
          className="ss-button flex-1"
          onClick={() => onPlay({
            id: album.id,
            type: 'album',
            name: album.name,
            artist,
          })}
        >
          <Play size={17} fill="currentColor" /> Play
        </button>

        <a
          href={`https://open.spotify.com/album/${album.id}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${album.name} on Spotify`}
          className="ss-button-secondary"
        >
          <ExternalLink size={17} />
        </a>
      </div>
    </article>
  );
}