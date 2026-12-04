export const SEMVER_PATTERN = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export type SemverTuple = readonly [number, number, number];

/**
 * Normalizes a `X.Y.Z` or `vX.Y.Z` tag string into bare `X.Y.Z` SemVer.
 * Rejects pre-releases, whitespace, or arbitrary strings.
 */
export function normalizeSemver(
  input: string | null | undefined,
): string | null {
  if (typeof input !== "string") return null;
  const match = SEMVER_PATTERN.exec(input);
  if (!match) return null;
  return `${match[1]}.${match[2]}.${match[3]}`;
}

export function parseSemverTuple(
  input: string | null | undefined,
): SemverTuple | null {
  const normalized = normalizeSemver(input);
  if (!normalized) return null;
  const parts = normalized.split(".").map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) {
    return null;
  }
  return [parts[0]!, parts[1]!, parts[2]!];
}

/**
 * Returns 1 if a > b, -1 if a < b, 0 if equal, or null if either is invalid.
 */
export function compareSemver(
  a: string | null | undefined,
  b: string | null | undefined,
): -1 | 0 | 1 | null {
  const tupleA = parseSemverTuple(a);
  const tupleB = parseSemverTuple(b);
  if (!tupleA || !tupleB) return null;

  for (let i = 0; i < 3; i += 1) {
    if (tupleA[i]! > tupleB[i]!) return 1;
    if (tupleA[i]! < tupleB[i]!) return -1;
  }
  return 0;
}

export function isNewerSemver(
  candidate: string | null | undefined,
  current: string | null | undefined,
): boolean {
  const normalizedCandidate = normalizeSemver(candidate);
  if (!normalizedCandidate) return false;
  const normalizedCurrent = normalizeSemver(current);
  if (!normalizedCurrent) return true;
  return compareSemver(normalizedCandidate, normalizedCurrent) === 1;
}
