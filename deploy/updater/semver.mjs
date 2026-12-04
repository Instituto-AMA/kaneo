const SEMVER_PATTERN = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/**
 * Validates and normalizes a release version/tag strictly to X.Y.Z.
 * Rejects pre-releases, shell metacharacters, digests, and floating tags like "latest".
 */
export function parseReleaseVersion(input) {
  if (typeof input !== "string") return null;
  const match = SEMVER_PATTERN.exec(input);
  if (!match) return null;

  const version = `${match[1]}.${match[2]}.${match[3]}`;
  return {
    version,
    tag: version,
  };
}

export function buildImageReference(repository, tag) {
  const normalizedRepo = String(repository || "")
    .trim()
    .replace(/\/+$/, "")
    .toLowerCase();
  if (!/^[a-z0-9.-]+(\/[a-z0-9._-]+)+$/.test(normalizedRepo)) {
    throw new Error(`Invalid image repository: ${repository}`);
  }
  const parsed = parseReleaseVersion(tag);
  if (!parsed) {
    throw new Error(`Invalid semantic release tag: ${tag}`);
  }
  return `${normalizedRepo}:${parsed.tag}`;
}
