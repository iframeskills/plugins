#!/usr/bin/env bash
# The repository's gate: every check that used to run in the validate-plugins
# workflow. Runs bare or inside scripts/check-in-container.sh.
# Usage: scripts/check.sh [step ...]   steps: plugins skill-sizes harness-trees pstack-tests gate-tests
# Set CHECK_SKIP_INSTALL=1 when node_modules already holds the pinned packages.
set -u
cd "$(dirname "$0")/.."

if [ -z "${CHECK_SKIP_INSTALL:-}" ]; then
  npm install --no-save --no-audit --no-fund --loglevel=error \
    ajv@8.21.0 ajv-formats@3.0.1 fast-check@4.5.3 || exit 1
fi

run_step() {
  case "$1" in
    plugins) node scripts/validate-plugins.mjs ;;
    skill-sizes) node scripts/check-skill-sizes.mjs ;;
    harness-trees) node scripts/generate-pstack-harness-trees.mjs --check ;;
    pstack-tests) node --disable-warning=ExperimentalWarning --test pstack/skills/*/scripts/test/*.test.ts ;;
    gate-tests) node --test scripts/test/*.test.mjs ;;
    *) echo "unknown step: $1" >&2; return 2 ;;
  esac
}

steps=("$@")
[ ${#steps[@]} -eq 0 ] && steps=(plugins skill-sizes harness-trees pstack-tests gate-tests)

failed=()
for s in "${steps[@]}"; do
  echo "== $s"
  run_step "$s" || failed+=("$s")
done

if [ ${#failed[@]} -gt 0 ]; then
  echo "FAILED: ${failed[*]}" >&2
  exit 1
fi
echo "all checks passed"
