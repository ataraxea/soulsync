import { describe, expect, it } from 'vitest';
import { recommendationScore } from './recommendation.utils.js';

describe('Recommendation ranking', () => {
  it('preserves scores with full confidence', () => {
    expect(recommendationScore(85, 100)).toBe(85);
  });

  it('reduces scores with low confidence', () => {
    expect(recommendationScore(100, 10)).toBe(55);
  });

  it('returns zero for no similarity', () => {
    expect(recommendationScore(0, 100)).toBe(0);
  });

  it('prefers reliable matches over sparse matches', () => {
    expect(
      recommendationScore(85, 100),
    ).toBeGreaterThan(
      recommendationScore(100, 10),
    );
  });

  it('rounds scores consistently', () => {
    expect(recommendationScore(83.33, 75)).toBe(72.91);
  });
});