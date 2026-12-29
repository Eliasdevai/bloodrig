#!/usr/bin/env bash
# On-demand isolated Blood v0.0.25 runner for bloodrig (0 MB idle RAM, --network none).
# Usage: tools/blood.sh <command...>   e.g. tools/blood.sh blood test
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CACHE="${BLOODRIG_CACHE:-$([[ -d /dev/shm ]] && echo /dev/shm || echo /tmp)/bloodrig_cache}"
mkdir -p -m 700 "$CACHE"

CPUS="${CPUS:-6}"
[[ "$CPUS" -gt 7 ]] && CPUS=7

exec docker run --rm \
  --network none \
  --user "$(id -u):$(id -g)" \
  --cap-drop ALL \
  --security-opt no-new-privileges:true \
  --cpus "$CPUS" \
  --cpu-shares 128 \
  --memory 2g \
  -e HOME=/tmp \
  -e BLOOD_CACHE_DIR=/cache \
  -e BLOOD_CC=/usr/bin/clang-20 \
  -v "$ROOT:/workspace" \
  -v "$CACHE:/cache" \
  bloodrig-toolchain:0.0.25 \
  "$@"
