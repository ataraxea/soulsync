import { describe, expect, it } from 'vitest';
import {
  cosineSimilarity,
  sharedPreferences,
  toWeightMap,
  weightedJaccard,
} from './similarity.js';

describe('Weighted Jaccard Similarity', () => {
  it('returns 1 for identical preferences', () => {
    const items = [{ id: 'artist-a', weight: 1 }];

    expect(weightedJaccard(items, items)).toBe(1);
  });

  it('returns 0 for completely different preferences', () => {
    expect(
      weightedJaccard(
        [{ id: 'a', weight: 1 }],
        [{ id: 'b', weight: 1 }],
      ),
    ).toBe(0);
  });

  it('accounts for different preference weights', () => {
    expect(
      weightedJaccard(
        [{ id: 'a', weight: 1 }],
        [{ id: 'a', weight: 0.5 }],
      ),
    ).toBe(0.5);
  });

  it('calculates partial overlap', () => {
    expect(
      weightedJaccard(
        [
          { id: 'a', weight: 1 },
          { id: 'b', weight: 1 },
        ],
        [
          { id: 'a', weight: 1 },
          { id: 'c', weight: 1 },
        ],
      ),
    ).toBeCloseTo(1 / 3);
  });

  it('returns 0 for empty preferences', () => {
    expect(weightedJaccard([], [])).toBe(0);
  });

  it('is symmetric', () => {
    const a = [{ id: 'a', weight: 0.8 }];
    const b = [{ id: 'a', weight: 0.4 }];

    expect(weightedJaccard(a, b)).toBe(weightedJaccard(b, a));
  });
});

describe('Cosine Similarity', () => {
  it('returns 1 for proportional preferences', () => {
    expect(
      cosineSimilarity(
        [
          { id: 'rock', weight: 1 },
          { id: 'pop', weight: 0.5 },
        ],
        [
          { id: 'rock', weight: 0.5 },
          { id: 'pop', weight: 0.25 },
        ],
      ),
    ).toBeCloseTo(1);
  });

  it('returns 0 for orthogonal preferences', () => {
    expect(
      cosineSimilarity(
        [{ id: 'rock', weight: 1 }],
        [{ id: 'jazz', weight: 1 }],
      ),
    ).toBe(0);
  });

  it('handles empty vectors', () => {
    expect(
      cosineSimilarity([], [{ id: 'rock', weight: 1 }]),
    ).toBe(0);
  });

  it('calculates partial genre overlap', () => {
    expect(
      cosineSimilarity(
        [
          { id: 'rock', weight: 1 },
          { id: 'pop', weight: 1 },
        ],
        [{ id: 'rock', weight: 1 }],
      ),
    ).toBeCloseTo(1 / Math.sqrt(2));
  });
});

describe('Preference utilities', () => {
  it('ignores invalid and zero weights', () => {
    const result = toWeightMap([
      { id: 'a', weight: 0 },
      { id: 'b', weight: -1 },
      { id: 'c', weight: Number.NaN },
      { id: 'd', weight: 1 },
    ]);

    expect([...result.keys()]).toEqual(['d']);
  });

  it('handles duplicate identifiers safely', () => {
    const result = toWeightMap([
      { id: 'a', weight: 0.3 },
      { id: 'a', weight: 0.9 },
    ]);

    expect(result.get('a')).toBe(0.9);
  });

  it('sorts shared preferences by shared weight', () => {
    const result = sharedPreferences(
      [
        { id: 'a', weight: 0.4 },
        { id: 'b', weight: 1 },
      ],
      [
        { id: 'a', weight: 0.8 },
        { id: 'b', weight: 0.9 },
      ],
    );

    expect(result.map((item) => item.id)).toEqual(['b', 'a']);
    expect(result[0].sharedWeight).toBe(0.9);
  });
});