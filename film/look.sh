#!/usr/bin/env bash
# look.sh 1.5,2.6,… [COLSxROWS] [WIDE]: pictures at those moments → out/film/look.jpg (ffmpeg only lays them side by side)
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p ../out/film
./blood.sh sh -c "rm -f /out/film; blood build film.main --release -o /out/film >/tmp/b 2>&1 || { cat /tmp/b >&2; exit 1; }; /out/film $1 /out/look.mp4 && ffmpeg -hide_banner -loglevel error -y -i /out/look.mp4 -vf 'scale=${3:-960}:-1,tile=${2:-2x4}' -frames:v 1 -q:v 2 /out/look.jpg"
