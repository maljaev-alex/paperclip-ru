import test from "node:test";
import assert from "node:assert/strict";
import { latestStableRelease, recentStableVersions, validateLatestCompatibility } from "../../tools/recent-stables.mjs";
import { fingerprintFromFiles } from "../../tools/lib/fingerprints.mjs";

test("recent stable window excludes prereleases, old releases and future timestamps", () => {
  const recent = recentStableVersions([{
    "2026.801.0": "2026-08-01T00:00:00.000Z",
    "2026.807.0": "2026-08-07T12:00:00.000Z",
    "2026.831.0-canary.1": "2026-08-31T01:00:00.000Z",
    "2026.901.0": "2026-09-01T00:00:00.000Z",
    "2026.907.0": "2026-09-07T00:00:00.000Z",
  }], { days: 30, now: new Date("2026-09-06T12:00:00.000Z") });
  assert.deepEqual(recent, [
    { version: "2026.901.0", publishedAt: "2026-09-01T00:00:00.000Z" },
    { version: "2026.807.0", publishedAt: "2026-08-07T12:00:00.000Z" },
  ]);
});

const packageIntegrity = `sha512-${Buffer.alloc(64, 1).toString("base64")}`;
const latest = { version: "2026.901.0", publishedAt: "2026-09-01T00:00:00.000Z", packageIntegrity };

test("the npm latest tag must resolve to a published stable with package integrity", () => {
  const metadata = { version: latest.version, "dist.integrity": packageIntegrity };
  const times = { [latest.version]: latest.publishedAt, "2026.831.0": "2026-08-31T00:00:00.000Z" };
  for (const output of [metadata, [metadata]]) {
    assert.deepEqual(latestStableRelease(output, times, new Date("2026-12-01")), latest);
  }
  assert.throws(() => latestStableRelease({ ...metadata, version: "2026.1201.0-canary.1" }, times), /official stable/);
  assert.throws(() => latestStableRelease(metadata, times, new Date("2026-08-31")), /publication time/);
  assert.throws(() => latestStableRelease(metadata, {}), /publication time/);
  assert.throws(() => latestStableRelease({ version: latest.version }, times, new Date("2026-12-01")), /package integrity/);
});

test("latest compatibility requires full support and matching npm and bundle fingerprints", () => {
  const files = { "index.html": "a".repeat(64) };
  const compatibility = {
    currentStable: "2026.901.0",
    policy: { releaseGate: "latest-stable" },
    releases: [{ version: "2026.901.0", publishedAt: latest.publishedAt, support: "full", tested: "2026-09-06" }],
  };
  const fingerprints = { versions: { "2026.901.0": {
    files,
    fileCount: 1,
    fingerprint: fingerprintFromFiles(files),
    packageIntegrity,
  } } };
  assert.deepEqual(validateLatestCompatibility(latest, compatibility, fingerprints), []);
  const missingLatest = validateLatestCompatibility({ ...latest, version: "2026.902.0" }, compatibility, fingerprints);
  assert.match(missingLatest.join("; "), /currentStable .* != 2026\.902\.0.*full support record.*fingerprint is missing/);
  fingerprints.versions[latest.version].packageIntegrity = "sha512-different";
  assert.match(validateLatestCompatibility(latest, compatibility, fingerprints).join("; "), /integrity differs from npm/);
  compatibility.releases[0].tested = null;
  assert.match(validateLatestCompatibility(latest, compatibility, fingerprints).join("; "), /tested date/);
  compatibility.releases[0].support = "best-effort";
  assert.match(validateLatestCompatibility(latest, compatibility, fingerprints).join("; "), /full support record/);
});
