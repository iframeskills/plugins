// Intent (SCR-914): validate-plugins.yml is gone and its checks run locally from
// scripts/check.sh, in a container on a clean tree (scripts/clean-tree.sh).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");

function cleanTree() {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "clean-tree-"));
  execFileSync(path.join(root, "scripts/clean-tree.sh"), [dest]);
  return dest;
}

test("no GitHub Actions workflow is left", () => {
  assert.equal(fs.existsSync(path.join(root, ".github/workflows")), false);
});

test("clean tree keeps edits and new files, drops ignored leftovers", () => {
  const stale = path.join(root, "node_modules/.clean-tree-probe");
  const fresh = path.join(root, "scripts/test/.untracked-probe.txt");
  fs.mkdirSync(path.dirname(stale), { recursive: true });
  fs.writeFileSync(stale, "x");
  fs.writeFileSync(fresh, "y");
  let dest;
  try {
    dest = cleanTree();
    assert.equal(fs.existsSync(path.join(dest, "node_modules/.clean-tree-probe")), false);
    assert.equal(fs.readFileSync(path.join(dest, "scripts/test/.untracked-probe.txt"), "utf8"), "y");
    assert.equal(
      fs.readFileSync(path.join(dest, "scripts/check.sh"), "utf8"),
      fs.readFileSync(path.join(root, "scripts/check.sh"), "utf8"),
    );
    assert.match(execFileSync("git", ["-C", dest, "ls-files", "*SKILL.md"], { encoding: "utf8" }), /SKILL\.md/);
  } finally {
    fs.rmSync(stale);
    fs.rmSync(fresh);
    if (dest) fs.rmSync(dest, { recursive: true });
  }
});

test("check.sh fails and names the step when a skill outgrows its baseline", () => {
  const dest = cleanTree();
  try {
    const skill = execFileSync("git", ["-C", dest, "ls-files", "*SKILL.md"], { encoding: "utf8" })
      .split("\n").filter(Boolean)[0];
    fs.appendFileSync(path.join(dest, skill), "\n" + "padding line\n".repeat(2000));
    execFileSync("git", ["-C", dest, "add", "-A"]);
    const r = spawnSync(path.join(dest, "scripts/check.sh"), ["skill-sizes"], {
      encoding: "utf8",
      env: { ...process.env, CHECK_SKIP_INSTALL: "1" },
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /FAILED: skill-sizes/);
  } finally {
    fs.rmSync(dest, { recursive: true });
  }
});

test("check.sh passes the skill-size step on the untouched tree", () => {
  const dest = cleanTree();
  try {
    const r = spawnSync(path.join(dest, "scripts/check.sh"), ["skill-sizes"], {
      encoding: "utf8",
      env: { ...process.env, CHECK_SKIP_INSTALL: "1" },
    });
    assert.equal(r.status, 0, r.stderr);
  } finally {
    fs.rmSync(dest, { recursive: true });
  }
});
