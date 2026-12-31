#!/usr/bin/env bash
# Copies the working tree to <dest> as a fresh git repository: tracked files
# with their uncommitted edits, plus untracked files that .gitignore does not
# exclude. node_modules, .env and other ignored leftovers never reach it, so a
# gate run there cannot pass on stale local state.
set -eu
dest=${1:?usage: clean-tree.sh <dest>}
src=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
mkdir -p "$dest"
(cd "$src" && git ls-files -z --cached --others --exclude-standard) |
  while IFS= read -r -d '' f; do
    [ -e "$src/$f" ] && printf '%s\0' "$f"
  done | (cd "$src" && xargs -0 -r cp --parents -t "$dest")
git -C "$dest" init -q
git -C "$dest" add -A
