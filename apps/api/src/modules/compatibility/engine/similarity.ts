import type {
  SharedPreference,
  WeightedPreference,
} from './compatibility.types.js';

export function toWeightMap(
  preferences: readonly WeightedPreference[],
): Map<string, number> {
  const result = new Map<string, number>();

  for (const item of preferences) {
    if (
      !item.id ||
      !Number.isFinite(item.weight) ||
      item.weight <= 0
    ) {
      continue;
    }

    const weight = Math.min(1, item.weight);

    result.set(
      item.id,
      Math.max(result.get(item.id) ?? 0, weight),
    );
  }

  return result;
}

export function weightedJaccard(
  first: readonly WeightedPreference[],
  second: readonly WeightedPreference[],
): number {
  const a = toWeightMap(first);
  const b = toWeightMap(second);

  const keys = new Set([...a.keys(), ...b.keys()]);

  let intersection = 0;
  let union = 0;

  for (const key of keys) {
    const x = a.get(key) ?? 0;
    const y = b.get(key) ?? 0;

    intersection += Math.min(x, y);
    union += Math.max(x, y);
  }

  return union > 0 ? intersection / union : 0;
}

export function cosineSimilarity(
  first: readonly WeightedPreference[],
  second: readonly WeightedPreference[],
): number {
  const a = toWeightMap(first);
  const b = toWeightMap(second);

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (const [key, weight] of a) {
    dotProduct += weight * (b.get(key) ?? 0);
    magnitudeA += weight * weight;
  }

  for (const weight of b.values()) {
    magnitudeB += weight * weight;
  }

  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }

  return Math.min(
    1,
    dotProduct / Math.sqrt(magnitudeA * magnitudeB),
  );
}

export function sharedPreferences(
  first: readonly WeightedPreference[],
  second: readonly WeightedPreference[],
): SharedPreference[] {
  const a = toWeightMap(first);
  const b = toWeightMap(second);

  const shared: SharedPreference[] = [];

  for (const [id, firstWeight] of a) {
    const secondWeight = b.get(id);

    if (secondWeight === undefined) {
      continue;
    }

    shared.push({
      id,
      firstWeight,
      secondWeight,
      sharedWeight: Math.min(firstWeight, secondWeight),
    });
  }

  return shared.sort(
    (x, y) =>
      y.sharedWeight - x.sharedWeight ||
      x.id.localeCompare(y.id),
  );
}