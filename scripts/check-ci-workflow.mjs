#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  RELEASE_WORKFLOWS,
  validateCiWorkflow,
  validateReleaseGate,
} from "./lib/ci-workflow-contract.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const read = (name) => readFileSync(resolve(root, `.github/workflows/${name}.yml`), "utf8");
const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const errors = [
  ...validateCiWorkflow(read("ci"), packageJson),
  ...validateReleaseGate(
    read("release-gate"),
    Object.fromEntries(RELEASE_WORKFLOWS.map((name) => [name, read(name)]))
  ),
];

if (errors.length > 0) {
  console.error("FAIL: CI workflow contract drift detected.");
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log("PASS: CI runs every required check, and the release gate runs them on the tagged commit.");
