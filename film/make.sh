#!/usr/bin/env bash
# make.sh story.json out.mp4 [WIDE] [QUALITY] [SHAPE]: a film of a story (README.md). SHAPE: wide, screen or portrait
# make.sh out.mp4 [WIDE] [QUALITY]: the first film, whose story is in code
# Everything in it is made by the program itself: pictures, music, H.264, AAC and the file
set -euo pipefail; here="$(cd "$(dirname "$0")" && pwd)"; . "$here/story.sh"
S=; if [[ "$1" == *.json ]]; then story "$1"; shift; fi
mkdir -p "$here/../out/film"; cd "$here"
[ -n "${FORCE:-}" ] || ./check.sh ${S:+"$STORY_DIR/${S#/story/}" "${4:-}"} || { echo "not made: first put that right (or FORCE=1)"; exit 1; }
if [ -n "$S" ]; then run="/out/film $S all /out/$1 ${2:--} ${3:--} ${4:-}"; else run="/out/film all /out/$1 ${2:-1920} ${3:-25}"; fi
./blood.sh sh -c "$build; $run && ls -la /out/$1"
