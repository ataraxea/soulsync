export function isValidTrackOrder(
  currentIds: readonly string[],
  requestedIds: readonly string[],
): boolean {
  if (currentIds.length !== requestedIds.length) {
    return false;
  }

  const current = new Set(currentIds);
  const requested = new Set(requestedIds);

  if (requested.size !== requestedIds.length) {
    return false;
  }

  return requestedIds.every((id) => current.has(id));
}