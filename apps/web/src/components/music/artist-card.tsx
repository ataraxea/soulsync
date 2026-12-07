import { ArrowUpRight } from 'lucide-react';
import { Artwork } from './artwork';
import type { MusicArtist } from '@/lib/spotify-types';

export function ArtistCard({ artist }: { artist: MusicArtist }) {
  return (
    <a
      href={`https://open.spotify.com/artist/${artist.id}`}
      target="_blank"
      rel="noopener noreferrer"
      className="ss-panel block min-w-0 p-4 hover:border-white/20"
    >
      <Artwork
        src={artist.images?.[0]?.url}
        name={artist.name}
        className="w-full"
      />

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-xl font-bold">{artist.name}</h3>
          <p className="mt-1 text-xs text-muted">Artist</p>
        </div>

        <ArrowUpRight size={20} className="shrink-0 text-lime" />
      </div>
    </a>
  );
}