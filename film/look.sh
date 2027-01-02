#!/usr/bin/env bash
# look.sh [story.json] 1.5,2.6,… [COLSxROWS] [WIDE] [SHAPE]: pictures at those moments → out/film/look.jpg (ffmpeg only lays them side by side)
set -euo pipefail; here="$(cd "$(dirname "$0")" && pwd)"; . "$here/story.sh"
S=; if [[ "$1" == *.json ]]; then story "$1"; shift; fi
mkdir -p "$here/../out/film"; cd "$here"
./blood.sh sh -c "$build; /out/film $S $1 /out/look.mp4 ${S:+- - ${4:-}} && ffmpeg -hide_banner -loglevel error -y -i /out/look.mp4 -vf 'scale=${3:-960}:-1,tile=${2:-2x4}' -frames:v 1 -q:v 2 /out/look.jpg"
