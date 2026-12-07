export function recommendationScore(
  score: number,
  confidence: number,
): number {
  const value = score * (0.5 + 0.5 * confidence / 100);

  return Math.round(value * 100) / 100;
}