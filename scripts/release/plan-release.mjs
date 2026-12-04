#!/usr/bin/env node
// Resolves the next release version on main. When no SemVer tag exists yet on
// the repository, bootstraps cleanly at 0.1.0; otherwise delegates to
// semantic-release dry-run.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const existingTags = execFileSync(
  "git",
  ["tag", "--merged", "HEAD", "-l", "v[0-9]*.[0-9]*.[0-9]*"],
  { encoding: "utf8" },
)
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);

if (existingTags.length === 0) {
  console.log("No existing vX.Y.Z tags found; bootstrapping at version 0.1.0");
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      "version=0.1.0\nbootstrap=true\n",
    );
  }
  process.exit(0);
}

const result = spawnSync("pnpm", ["exec", "semantic-release", "--dry-run"], {
  stdio: "inherit",
  env: process.env,
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, "bootstrap=false\n");
}
