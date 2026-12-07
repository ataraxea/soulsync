export interface SpotifyImage {
  url: string;
  width: number | null;
  height: number | null;
}

export interface SpotifyArtistRef {
  id: string;
  name: string;
  external_urls?: { spotify?: string };
}

export interface SpotifyAlbum {
  id: string;
  name: string;
  artists: SpotifyArtistRef[];
  images: SpotifyImage[];
  release_date?: string;
  total_tracks?: number;
  album_type?: string;
  external_urls?: { spotify?: string };
}

export interface MusicTrack {
  id: string;
  name: string;
  artists: SpotifyArtistRef[];
  album: SpotifyAlbum;
  duration_ms?: number;
  explicit?: boolean;
  external_urls?: { spotify?: string };
}

export interface MusicArtist extends SpotifyArtistRef {
  images?: SpotifyImage[];
}

export interface SpotifyPage<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
  next: string | null;
}

export interface SpotifySearchResponse {
  tracks?: SpotifyPage<MusicTrack>;
  albums?: SpotifyPage<SpotifyAlbum>;
  artists?: SpotifyPage<MusicArtist>;
}

export type SearchType = 'track' | 'album' | 'artist';

export type TimeRange =
  | 'short_term'
  | 'medium_term'
  | 'long_term';

export interface PlaybackItem {
  id: string;
  type: 'track' | 'album';
  name: string;
  artist: string;
}