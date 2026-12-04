#!/usr/bin/env node
// Creates the initial v0.1.0 tag and GitHub Release when no SemVer tags exist
// yet on main, matching the commit and asset layout used by semantic-release.
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const version = process.argv[2] || "0.1.0";
const tag = `v${version}`;
const repo = process.env.GITHUB_REPOSITORY || "Instituto-AMA/kaneo";
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

const run = (cmd, args, options = {}) =>
  execFileSync(cmd, args, {
    encoding: "utf8",
    stdio: options.stdio ?? ["ignore", "pipe", "pipe"],
    env: options.env ?? process.env,
  });

run(process.execPath, ["scripts/release/apply-version.mjs", version], {
  stdio: "inherit",
});

const logRaw = run("git", [
  "log",
  "--no-merges",
  "--format=%s (%h)",
  "-n",
  "25",
]).trim();
const notes = [
  `## v${version}`,
  "",
  "Initial automated semantic release for Instituto AMA.",
  "",
  "### Recent Changes",
  ...logRaw
    .split("\n")
    .filter(Boolean)
    .map((line) => `- ${line}`),
].join("\n");

const notesPath = join(tmpdir(), `kaneo-release-notes-${version}.md`);
writeFileSync(notesPath, `${notes}\n`);

const existingChangelog = existsSync("CHANGELOG.md")
  ? readFileSync("CHANGELOG.md", "utf8")
  : "";
const nextChangelog = existingChangelog.trim()
  ? `${notes}\n\n${existingChangelog}`
  : `# Changelog\n\n${notes}\n`;
writeFileSync("CHANGELOG.md", nextChangelog);

run("git", [
  "add",
  "package.json",
  "packages/config/package.json",
  "packages/plugin-sdk/package.json",
  "charts/kaneo/Chart.yaml",
  "CHANGELOG.md",
]);

const diffStatus = run("git", ["status", "--porcelain"]).trim();
if (diffStatus) {
  run("git", ["commit", "-m", `chore(release): ${tag} [skip ci]`], {
    stdio: "inherit",
  });
}

run("git", ["tag", "-a", tag, "-m", `Release ${tag}`], { stdio: "inherit" });
run("git", ["push", "origin", "HEAD:main", "--follow-tags"], {
  stdio: "inherit",
});

run(
  "gh",
  [
    "release",
    "create",
    tag,
    "--repo",
    repo,
    "--title",
    tag,
    "--notes-file",
    notesPath,
  ],
  {
    stdio: "inherit",
    env: { ...process.env, GH_TOKEN: token },
  },
);

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
}
