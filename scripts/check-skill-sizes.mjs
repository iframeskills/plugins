// Ratchet on agent token cost: a SKILL.md is read into context whole when its
// skill loads, so its byte size is the cost. Skills may shrink freely; growing
// one past its recorded size, or adding one over the default cap, fails.
// Run with --update after a deliberate change to rewrite the baseline.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const baselinePath = path.join(root, "scripts/skill-size-baseline.json");
const NEW_SKILL_CAP = 8000;

const files = execFileSync("git", ["ls-files", "*SKILL.md"], { cwd: root, encoding: "utf8" })
  .split("\n").filter(Boolean).sort();
const sizes = Object.fromEntries(files.map((f) => [f, fs.statSync(path.join(root, f)).size]));

if (process.argv.includes("--update")) {
  fs.writeFileSync(baselinePath, JSON.stringify(sizes, null, 2) + "\n");
  console.log(`Wrote ${files.length} skill sizes to ${path.relative(root, baselinePath)}`);
  process.exit(0);
}

const baseline = JSON.parse(fs.readFileSync(baselinePath, "utf8"));
const failures = [];
for (const [file, size] of Object.entries(sizes)) {
  const limit = baseline[file] ?? NEW_SKILL_CAP;
  if (size > limit) {
    failures.push(`${file}: ${size} bytes exceeds ${limit}${file in baseline ? " (baseline)" : " (new-skill cap)"}`);
  }
}
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`${files.length} skills within their size baseline`);
