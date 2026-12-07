'use client';

import { ExternalLink, X } from 'lucide-react';
import type { PlaybackItem } from '@/lib/spotify-types';

export function SpotifyPlayer({
  item,
  onClose,
}: {
  item: PlaybackItem;
  onClose: () => void;
}) {
  if (!/^[A-Za-z0-9]{22}$/.test(item.id)) return null;

  const path = `${item.type}/${item.id}`;

  return (
    <section id="spotify-player" className="ss-panel border-lime/20 p-5 md:p-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="ss-eyebrow text-lime">Now playing on Spotify</div>
          <h2 className="mt-2 truncate text-2xl font-bold">{item.name}</h2>
          <p className="truncate text-sm text-muted">{item.artist}</p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={`https://open.spotify.com/${path}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open in Spotify"
            className="text-muted hover:text-lime"
          >
            <ExternalLink size={20} />
          </a>

          <button
            onClick={onClose}
            aria-label="Close Spotify player"
            className="text-muted hover:text-white"
          >
            <X size={23} />
          </button>
        </div>
      </div>

      <iframe
        key={path}
        title={`Spotify player: ${item.name}`}
        src={`https://open.spotify.com/embed/${path}`}
        width="100%"
        height={item.type === 'album' ? 352 : 152}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        className="rounded-xl"
      />

      <p className="mt-3 text-xs text-muted">
        Playback is provided by Spotify and depends on your
        account and browser availability.
      </p>
    </section>
  );
}