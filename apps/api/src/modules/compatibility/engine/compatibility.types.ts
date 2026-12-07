export interface WeightedPreference {
  id: string;
  weight: number;
}

export interface MusicTaste {
  artists: readonly WeightedPreference[];
  tracks: readonly WeightedPreference[];
  genres: readonly WeightedPreference[];
}

export interface CompatibilityResult {
  score: number;
  artistScore: number;
  trackScore: number;
  genreScore: number;
  confidence: number;
  algorithmVersion: string;
  label: string;
  available: boolean;
}

export interface SharedPreference {
  id: string;
  firstWeight: number;
  secondWeight: number;
  sharedWeight: number;
}