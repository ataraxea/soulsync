import {
  ALGORITHM_VERSION,
  COMPATIBILITY_WEIGHTS,
  CONFIDENCE_TARGET,
} from './compatibility.constants.js';
import {
  cosineSimilarity,
  toWeightMap,
  weightedJaccard,
} from './similarity.js';
import type {
  CompatibilityResult,
  MusicTaste,
} from './compatibility.types.js';

type Category = keyof MusicTaste;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function getLabel(
  score: number,
  confidence: number,
  available: boolean,
): string {
  if (!available) return 'Insufficient Data';
  if (confidence < 40) return 'Early Connection';
  if (score >= 90) return 'Musical Soulmates';
  if (score >= 75) return 'Strong Connection';
  if (score >= 50) return 'Shared Vibes';
  if (score >= 25) return 'Different Frequencies';
  return 'Different Worlds';
}

export function calculateCompatibility(
  first: MusicTaste,
  second: MusicTaste,
): CompatibilityResult {
  const categories: Category[] = [
    'artists',
    'genres',
    'tracks',
  ];

  const similarities = {
    artists: weightedJaccard(first.artists, second.artists),
    genres: cosineSimilarity(first.genres, second.genres),
    tracks: weightedJaccard(first.tracks, second.tracks),
  };

  let weightedScore = 0;
  let availableWeight = 0;
  let confidenceValue = 0;

  for (const category of categories) {
    const firstCount = toWeightMap(first[category]).size;
    const secondCount = toWeightMap(second[category]).size;

    if (firstCount === 0 || secondCount === 0) {
      continue;
    }

    const categoryWeight = COMPATIBILITY_WEIGHTS[category];

    availableWeight += categoryWeight;

    weightedScore +=
      similarities[category] * categoryWeight;

    const coverage = Math.min(
      1,
      Math.min(firstCount, secondCount) /
        CONFIDENCE_TARGET[category],
    );

    confidenceValue += coverage * categoryWeight;
  }

  const available = availableWeight > 0;

  const score = available
    ? round((weightedScore / availableWeight) * 100)
    : 0;

  const confidence = round(confidenceValue * 100);

  return {
    score,
    artistScore: round(similarities.artists * 100),
    trackScore: round(similarities.tracks * 100),
    genreScore: round(similarities.genres * 100),
    confidence,
    algorithmVersion: ALGORITHM_VERSION,
    label: getLabel(score, confidence, available),
    available,
  };
}