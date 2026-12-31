#!/usr/bin/env bash
# Runs scripts/check.sh in a container from a pinned image, on a clean copy of
# the tree. scripts/check.sh alone runs the same checks without a container.
# Usage: scripts/check-in-container.sh [step ...]
set -eu
IMAGE=docker.io/library/node@sha256:3f85f6ebae3420802287ac84c5d8f12390b5b594d1348c23940151ea59a2e3e6 # node:22-slim

here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
"$here/clean-tree.sh" "$work/tree"

# The image lacks git (check-skill-sizes.mjs) and ps (statechart signal tests); install it into the throwaway container, not the image.
docker run --rm -v "$work/tree:/work" -w /work "$IMAGE" \
  bash -c 'apt-get update -qq >/dev/null && apt-get install -y -qq git procps >/dev/null && git config --global --add safe.directory /work && exec scripts/check.sh "$@"' _ "$@"
