'use client';

import { ExternalLink, Play } from 'lucide-react';
import { Artwork } from './artwork';
import type { MusicTrack, PlaybackItem } from '@/lib/spotify-types';

function duration(ms?: number) {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '';

  const seconds = Math.floor(ms / 1000);

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function TrackRow({
  track,
  index,
  onPlay,
}: {
  track: MusicTrack;
  index: number;
  onPlay: (item: PlaybackItem) => void;
}) {
  const artist = track.artists.map(item => item.name).join(', ');

  return (
    <article className="group flex items-center gap-3 rounded-2xl border border-transparent bg-raised/60 p-3 transition hover:border-white/10 hover:bg-raised md:gap-4">
      <span className="hidden w-7 shrink-0 text-center font-display text-sm text-muted sm:block">
        {String(index + 1).padStart(2, '0')}
      </span>

      <a
        href={`https://open.spotify.com/track/${track.id}`}
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0"
      >
        <Artwork
          src={track.album?.images?.[0]?.url}
          name={track.name}
          className="size-14 md:size-16"
        />
      </a>

      <div className="min-w-0 flex-1">
        <a
          href={`https://open.spotify.com/track/${track.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="block truncate font-semibold hover:text-lime"
        >
          {track.name}
        </a>

        <p className="mt-1 truncate text-sm text-muted">{artist}</p>

        <p className="mt-1 truncate text-xs text-muted">
          {track.album?.name}
          {track.explicit ? ' · Explicit' : ''}
        </p>
      </div>

      <span className="hidden text-sm text-muted md:block">
        {duration(track.duration_ms)}
      </span>

      <a
        href={`https://open.spotify.com/track/${track.id}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${track.name} on Spotify`}
        className="hidden p-2 text-muted hover:text-white sm:block"
      >
        <ExternalLink size={18} />
      </a>

      <button
        aria-label={`Play ${track.name}`}
        onClick={() => onPlay({
          id: track.id,
          type: 'track',
          name: track.name,
          artist,
        })}
        className="grid size-11 shrink-0 place-items-center rounded-full bg-lime text-background hover:scale-105"
      >
        <Play size={19} fill="currentColor" />
      </button>
    </article>
  );
}