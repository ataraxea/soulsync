import { describe, expect, it } from 'vitest';
import { calculateCompatibility } from './compatibility.engine.js';
import type { MusicTaste } from './compatibility.types.js';

const empty: MusicTaste = {
  artists: [],
  genres: [],
  tracks: [],
};

const full: MusicTaste = {
  artists: Array.from({ length: 5 }, (_, i) => ({
    id: `artist-${i}`,
    weight: 1,
  })),
  genres: Array.from({ length: 3 }, (_, i) => ({
    id: `genre-${i}`,
    weight: 1,
  })),
  tracks: Array.from({ length: 5 }, (_, i) => ({
    id: `track-${i}`,
    weight: 1,
  })),
};

describe('Compatibility Engine', () => {
  it('returns 100% for identical full profiles', () => {
    const result = calculateCompatibility(full, full);

    expect(result.score).toBe(100);
    expect(result.confidence).toBe(100);
    expect(result.label).toBe('Musical Soulmates');
    expect(result.available).toBe(true);
  });

  it('returns 0% for completely different profiles', () => {
    const other: MusicTaste = {
      artists: [{ id: 'different-artist', weight: 1 }],
      genres: [{ id: 'different-genre', weight: 1 }],
      tracks: [{ id: 'different-track', weight: 1 }],
    };

    const result = calculateCompatibility(full, other);

    expect(result.score).toBe(0);
    expect(result.available).toBe(true);
  });

  it('handles two empty profiles', () => {
    const result = calculateCompatibility(empty, empty);

    expect(result.available).toBe(false);
    expect(result.score).toBe(0);
    expect(result.confidence).toBe(0);
    expect(result.label).toBe('Insufficient Data');
  });

  it('handles one empty profile', () => {
    const result = calculateCompatibility(full, empty);

    expect(result.available).toBe(false);
    expect(result.confidence).toBe(0);
  });

  it('does not punish missing categories', () => {
    const partial: MusicTaste = {
      ...empty,
      artists: full.artists,
    };

    const result = calculateCompatibility(full, partial);

    expect(result.score).toBe(100);
    expect(result.confidence).toBe(45);
  });

  it('reports low confidence for sparse profiles', () => {
    const partial: MusicTaste = {
      ...empty,
      artists: [{ id: 'a', weight: 1 }],
    };

    const result = calculateCompatibility(partial, partial);

    expect(result.score).toBe(100);
    expect(result.confidence).toBe(9);
    expect(result.label).toBe('Early Connection');
  });

  it('applies the configured category weights', () => {
    const first: MusicTaste = {
      artists: [{ id: 'a', weight: 1 }],
      genres: [{ id: 'g', weight: 1 }],
      tracks: [{ id: 't', weight: 1 }],
    };

    const second: MusicTaste = {
      artists: [{ id: 'a', weight: 1 }],
      genres: [{ id: 'other', weight: 1 }],
      tracks: [{ id: 't', weight: 1 }],
    };

    const result = calculateCompatibility(first, second);

    expect(result.artistScore).toBe(100);
    expect(result.genreScore).toBe(0);
    expect(result.trackScore).toBe(100);
    expect(result.score).toBe(70);
  });

  it('produces symmetric scores', () => {
    const other: MusicTaste = {
      ...full,
      artists: [{ id: 'artist-0', weight: 0.5 }],
    };

    expect(
      calculateCompatibility(full, other),
    ).toEqual(
      calculateCompatibility(other, full),
    );
  });

  it('includes the algorithm version', () => {
    expect(
      calculateCompatibility(full, full).algorithmVersion,
    ).toBe('1.0');
  });
});