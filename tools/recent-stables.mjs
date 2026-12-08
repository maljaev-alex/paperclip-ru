#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { fingerprintFromFiles } from "./lib/fingerprints.mjs";

const PROJECT_ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OFFICIAL_NPM_REGISTRY = "https://registry.npmjs.org";
const STABLE_VERSION = /^\d+\.\d+\.\d+$/;

function timeObject(value) {
  if (Array.isArray(value)) return value[0] || {};
  return value && typeof value === "object" ? value : {};
}

export function recentStableVersions(timeData, { days = 30, now = new Date() } = {}) {
  if (!Number.isInteger(days) || days < 1 || days > 365) throw new Error("days must be an integer from 1 to 365");
  const upper = new Date(now).getTime();
  if (!Number.isFinite(upper)) throw new Error("Invalid compatibility reference time");
  const lower = upper - days * 24 * 60 * 60 * 1000;
  return Object.entries(timeObject(timeData))
    .filter(([version]) => STABLE_VERSION.test(version))
    .map(([version, published]) => ({ version, publishedAt: new Date(published).toISOString() }))
    .filter((entry) => {
      const published = Date.parse(entry.publishedAt);
      return published >= lower && published <= upper;
    })
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || b.version.localeCompare(a.version));
}

export function latestStableRelease(metadata, timeData, now = new Date()) {
  const { version, "dist.integrity": packageIntegrity } = timeObject(metadata);
  if (!STABLE_VERSION.test(version || "")) throw new Error("npm latest must be an official stable Paperclip version");
  const published = Date.parse(timeObject(timeData)[version]);
  const upper = new Date(now).getTime();
  if (!Number.isFinite(published) || !Number.isFinite(upper) || published > upper) {
    throw new Error(`${version}: missing or invalid npm publication time`);
  }
  if (!/^sha512-[A-Za-z0-9+/]{86}==$/.test(packageIntegrity || "")) {
    throw new Error(`${version}: missing or invalid npm package integrity`);
  }
  return { version, publishedAt: new Date(published).toISOString(), packageIntegrity };
}

export function validateLatestCompatibility(latest, compatibility, fingerprints) {
  const errors = [];
  const { version, publishedAt, packageIntegrity } = latest;
  if (compatibility?.policy?.releaseGate !== "latest-stable") {
    errors.push("policy.releaseGate must be latest-stable");
  }
  if (compatibility?.currentStable !== version) {
    errors.push(`currentStable ${compatibility?.currentStable ?? "<missing>"} != ${version}`);
  }
  const declared = (compatibility?.releases || []).find((release) => release.version === version);
  if (declared?.support !== "full") {
    errors.push(`${version}: full support record is missing`);
  } else {
    if (!declared.tested) errors.push(`${version}: tested date is missing`);
    if (declared.publishedAt !== publishedAt) errors.push(`${version}: publishedAt differs from npm`);
  }
  const fingerprint = fingerprints?.versions?.[version];
  if (!fingerprint?.files || !Object.keys(fingerprint.files).length) {
    return [...errors, `${version}: official ui-dist fingerprint is missing`];
  }
  if (fingerprint.packageIntegrity !== packageIntegrity) errors.push(`${version}: package integrity differs from npm`);
  if (fingerprint.fileCount !== Object.keys(fingerprint.files).length) errors.push(`${version}: fingerprint fileCount is inconsistent`);
  if (fingerprint.fingerprint !== fingerprintFromFiles(fingerprint.files)) errors.push(`${version}: fingerprint digest is inconsistent`);
  return errors;
}

function registryView(spec, ...fields) {
  const args = ["view", spec, ...fields, "--json", `--registry=${OFFICIAL_NPM_REGISTRY}`];
  const opts = { cwd: PROJECT_ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], windowsHide: true };
  const output = process.platform === "win32"
    ? execFileSync(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", "npm", ...args], opts)
    : execFileSync("npm", args, opts);
  return JSON.parse(output);
}

function argValue(name, fallback) {
  const index = process.argv.indexOf(name);
  return index === -1 ? fallback : process.argv[index + 1];
}

async function main() {
  const days = Number(argValue("--days", "30"));
  const now = new Date(process.env.PAPERCLIP_COMPAT_NOW || Date.now());
  const latestOnly = process.argv.includes("--latest");
  const check = process.argv.includes("--check");
  if (check && !latestOnly) throw new Error("--check requires --latest");
  const metadata = latestOnly ? registryView("@paperclipai/server@latest", "version", "dist.integrity") : null;
  const timeData = registryView("@paperclipai/server", "time");
  const releases = latestOnly ? [latestStableRelease(metadata, timeData, now)] : recentStableVersions(timeData, { days, now });
  if (check) {
    const compatibility = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data", "compatibility.json"), "utf8"));
    const fingerprints = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data", "fingerprints.json"), "utf8"));
    const errors = validateLatestCompatibility(releases[0], compatibility, fingerprints);
    if (errors.length) throw new Error(errors.join("; "));
  }
  console.log(JSON.stringify(process.argv.includes("--details") ? releases : releases.map((entry) => entry.version)));
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
