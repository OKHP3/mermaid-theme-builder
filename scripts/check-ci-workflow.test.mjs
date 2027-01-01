import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  RELEASE_WORKFLOWS,
  REQUIRED_COMMANDS,
  validateCiWorkflow,
  validateReleaseGate,
} from "./lib/ci-workflow-contract.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workflow = readFileSync(resolve(root, ".github/workflows/ci.yml"), "utf8").replace(
  /\r\n/g,
  "\n"
);
const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));

function errorsFor(candidate) {
  return validateCiWorkflow(candidate, packageJson);
}

test("the current CI workflow satisfies the contract", () => {
  assert.deepEqual(errorsFor(workflow), []);
});

test("push and pull requests must target main", () => {
  const withoutPushMain = workflow.replace(
    "  push:\n    branches: [main]",
    "  push:\n    branches: [develop]"
  );
  const withoutPullRequestMain = workflow.replace(
    "  pull_request:\n    branches: [main]",
    "  pull_request:\n    branches: [develop]"
  );

  assert.match(errorsFor(withoutPushMain).join("\n"), /push.*does not target main/);
  assert.match(errorsFor(withoutPullRequestMain).join("\n"), /pull_request.*does not target main/);
});

for (const command of REQUIRED_COMMANDS) {
  const runLine = `        run: ${command}`;

  test(`${command} cannot be removed`, () => {
    assert.match(
      errorsFor(workflow.replace(runLine, "")).join("\n"),
      new RegExp(`active ci job is missing "${command}"`)
    );
  });

  test(`${command} cannot be hidden in a comment`, () => {
    assert.match(
      errorsFor(workflow.replace(runLine, `        # run: ${command}`)).join("\n"),
      new RegExp(`active ci job is missing "${command}"`)
    );
  });

  test(`${command} cannot be placed in a disabled step`, () => {
    const disabled = workflow.replace(runLine, `        if: false\n${runLine}`);
    assert.match(
      errorsFor(disabled).join("\n"),
      new RegExp(`active ci job is missing "${command}"`)
    );
  });

  test(`${command} cannot be satisfied by another job`, () => {
    const moved = `${workflow.replace(runLine, "")}
  decoy:
    runs-on: ubuntu-latest
    steps:
      - run: ${command}
`;
    assert.match(errorsFor(moved).join("\n"), new RegExp(`active ci job is missing "${command}"`));
  });
}

const readWorkflow = (name) =>
  readFileSync(resolve(root, `.github/workflows/${name}.yml`), "utf8").replace(/\r\n/g, "\n");
const release = readWorkflow("release-gate");
const called = Object.fromEntries(RELEASE_WORKFLOWS.map((name) => [name, readWorkflow(name)]));
const gateErrors = (candidate, workflows = called) =>
  validateReleaseGate(candidate, workflows).join("\n");

test("the release gate runs every check on the tagged commit", () => {
  assert.equal(gateErrors(release), "");
});

for (const name of RELEASE_WORKFLOWS) {
  test(`the release gate cannot drop ${name}.yml`, () => {
    const uses = `    uses: ./.github/workflows/${name}.yml`;
    assert.ok(release.includes(uses));
    for (const candidate of [release.replace(uses, ""), release.replace(uses, `    #${uses}`)]) {
      assert.match(gateErrors(candidate), new RegExp(`does not run ${name}\\.yml`));
    }
    const disabled = release.replace(uses, `    if: false\n${uses}`);
    assert.match(gateErrors(disabled), /can be skipped or ignored/);
    const uncallable = { ...called, [name]: called[name].replace("  workflow_call:\n", "") };
    assert.match(gateErrors(release, uncallable), new RegExp(`${name}\\.yml cannot be called`));
  });
}

test("a required step or job cannot be skipped or ignored", () => {
  const step = "        run: pnpm test\n";
  const job = "    name: Typecheck & Build\n";
  for (const line of ["if: github.ref_type != 'tag'", "continue-on-error: true"]) {
    assert.match(
      errorsFor(workflow.replace(step, `        ${line}\n${step}`)).join("\n"),
      /missing "pnpm test"/
    );
    assert.match(
      errorsFor(workflow.replace(job, `${job}    ${line}\n`)).join("\n"),
      /job "ci" can be skipped or ignored/
    );
  }
});

test("a called workflow has to run its tests", () => {
  for (const [name, command] of [
    ["e2e", "pnpm test:e2e"],
    ["link-check", "bash scripts/check-links.sh"],
    ["skill-tests", "node --test tests/*.test.mjs"],
  ]) {
    const run = `        run: ${command}`;
    assert.ok(called[name].includes(run));
    for (const text of ["        run: echo skip", `        if: false\n${run}`]) {
      const changed = { ...called, [name]: called[name].replace(run, text) };
      assert.match(gateErrors(release, changed), new RegExp(`${name}\\.yml does not run`));
    }
  }
});

test("the release gate keeps its own checks and its tag pattern", () => {
  assert.match(gateErrors(release.replace("'v[0-9]*'", "'never'")), /every version tag/);
  assert.match(
    gateErrors(release.replace("run: bash scripts/check-changelog.sh", "run: echo")),
    /does not check the changelog/
  );
  const compare = 'if [[ "$TAG" != "$version" ]]; then';
  assert.ok(release.includes(compare));
  assert.match(gateErrors(release.replace(compare, "if false; then")), /does not compare the tag/);
});

test("no release job can run before the checks pass", () => {
  const needs = "    needs: [changelog-check, ci, e2e, links, skills]\n";
  assert.equal(release.split(needs).length, 3);
  for (const job of ["draft-release", "capture-screenshot"]) {
    const start = release.indexOf(`  ${job}:\n`);
    const withNeeds = (text) =>
      gateErrors(release.slice(0, start) + release.slice(start).replace(needs, text));
    assert.match(
      withNeeds(""),
      new RegExp(`"${job}" does not wait for changelog-check, ci, e2e, links, skills`)
    );
    assert.match(
      withNeeds("    needs: [ci, e2e, links, skills]\n"),
      /does not wait for changelog-check/
    );
    assert.match(
      withNeeds(`${needs}    if: always()\n`),
      /condition that can run it after a failed check/
    );
    const list =
      "    needs:\n      - changelog-check\n      - ci\n      - e2e\n      - links\n      - skills\n";
    assert.equal(withNeeds(list), "");
  }
});

test("the release gate drafts a release and never publishes one", () => {
  const creates = release.match(/gh release .*/g).filter((line) => !line.includes("release view"));
  assert.equal(creates.length, 1);
  assert.match(creates[0], /^gh release create "\$TAG" --draft --verify-tag/);
  assert.match(
    release,
    /- name: Save the draft\n {8}if: github\.event_name == 'push'\n/,
    "a rehearsal must not save a draft"
  );
});

test("no shell step pastes the version into its own text", () => {
  for (const script of release.split(/\n {8}run: /).slice(1)) {
    const body = script.split(/\n {0,8}\S/)[0];
    assert.doesNotMatch(body, /\$\{\{ *(?:env\.TAG|inputs\.|github\.ref_name)/);
  }
});

test("release screenshot commits cannot suppress post-merge validation", () => {
  assert.doesNotMatch(
    release,
    /\[(?:skip ci|ci skip|no ci|skip actions|actions skip)\]|skip-checks:\s*true/i
  );
});
