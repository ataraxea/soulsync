export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio?: string | null;
  email?: string;
  isPublic?: boolean;
}

export interface AuthResponse {
  accessToken: string;
}

export interface MusicStats {
  artistCount: number;
  trackCount: number;
  genreCount: number;
  profileCompletion: number;
  updatedAt?: string;
}

export interface Recommendation {
  user: User;
  score: number;
  artistScore: number;
  genreScore: number;
  trackScore: number;
  confidence: number;
  label: string;
  recommendationScore: number;
  sharedCounts: {
    artists: number;
    tracks: number;
    genres: number;
  };
}

export interface Page<T> {
  items: T[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
  };
}

export interface Playlist {
  id: string;
  ownerId: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  visibility: 'PRIVATE' | 'FRIENDS' | 'PUBLIC';
  owner: User;
  _count: {
    tracks: number;
    members: number;
  };
}

export interface Friendship {
  id: string;
  status: string;
  direction: string;
  user: User;
}

export interface SpotifyStatus {
  provider: string;
  configured: boolean;
  connected: boolean;
  account: {
    id: string;
    expiresAt: string;
  } | null;
}

export interface SpotifyTrack {
  id: string;
  name: string;
  artists: { id: string; name: string }[];
  album: {
    name: string;
    images: {
      url: string;
      width: number | null;
      height: number | null;
    }[];
  };
  external_urls?: { spotify?: string };
}

export interface SpotifyArtist {
  id: string;
  name: string;
  images?: { url: string }[];
  external_urls?: { spotify?: string };
}