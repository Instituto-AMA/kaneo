import { VersionUpdatePill } from "@/components/admin/system/version-update-pill";
import { DEFAULT_KANEO_GITHUB_REPO } from "@/hooks/queries/admin/self-update-state";

export function VersionDisplay() {
  const version = __APP_VERSION__;
  const changelogUrl = `https://github.com/${DEFAULT_KANEO_GITHUB_REPO}/releases`;

  return (
    <div className="flex items-center justify-center gap-1.5 px-2 py-1.5">
      <a
        href={changelogUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="font-mono text-xs text-muted-foreground tabular-nums transition-colors duration-200 hover:text-foreground"
      >
        v{version}
      </a>
      <VersionUpdatePill />
    </div>
  );
}
