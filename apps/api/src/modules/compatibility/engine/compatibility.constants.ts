export const ALGORITHM_VERSION = '1.0';

export const COMPATIBILITY_WEIGHTS = {
  artists: 0.45,
  genres: 0.30,
  tracks: 0.25,
} as const;

export const CONFIDENCE_TARGET = {
  artists: 5,
  genres: 3,
  tracks: 5,
} as const;