'use client';

import {
  AudioLines,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  X,
} from 'lucide-react';
import { useMusicPlayer } from '@/components/providers/music-player-provider';

export function GlobalMusicPlayer() {
  const {
    item,
    expanded,
    close,
    toggleExpanded,
  } = useMusicPlayer();

  if (!item) return null;

  const path = `${item.type}/${item.id}`;

  return (
    <aside
      aria-label="Spotify music player"
      className="ss-global-player"
    >
      <div className="ss-global-player-panel">
        <header className="flex items-center gap-3 p-3 md:p-4">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-lime/10">
            <AudioLines size={25} className="text-lime" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">
              {item.name}
            </p>

            <p className="mt-1 truncate text-xs text-muted">
              {item.artist} | Spotify
            </p>
          </div>

          <a
            href={`https://open.spotify.com/${path}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open in Spotify"
            title="Open in Spotify"
            className="hidden p-2 text-muted hover:text-lime sm:block"
          >
            <ExternalLink size={19} />
          </a>

          <button
            type="button"
            onClick={toggleExpanded}
            aria-expanded={expanded}
            aria-controls="global-spotify-embed"
            aria-label={expanded ? 'Collapse player' : 'Expand player'}
            className="p-2 text-muted hover:text-white"
          >
            {expanded
              ? <ChevronDown size={23} />
              : <ChevronUp size={23} />}
          </button>

          <button
            type="button"
            onClick={close}
            aria-label="Close music player"
            title="Close player"
            className="p-2 text-muted hover:text-pink"
          >
            <X size={23} />
          </button>
        </header>

        <div
          id="global-spotify-embed"
          aria-hidden={!expanded}
          inert={!expanded}
          className="ss-global-player-embed"
          data-expanded={expanded}
        >
          <div className="overflow-hidden">
            <div className="px-3 pb-3">
              <iframe
                key={path}
                title={`Spotify: ${item.name}`}
                src={`https://open.spotify.com/embed/${path}`}
                width="100%"
                height={item.type === 'album' ? 352 : 152}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                className="block rounded-xl border-0"
              />

              <p className="mt-2 text-[10px] text-muted">
                Playback provided by Spotify.
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}