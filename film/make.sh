#!/usr/bin/env bash
# make.sh out.mp4 [WIDE] [QUALITY]: the whole film. Everything in it is made by the program itself: pictures, music, H.264, AAC and the file
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p ../out/film
[ -n "${FORCE:-}" ] || ./check.sh || { echo "not made: first put that right (or FORCE=1)"; exit 1; }
./blood.sh sh -c "rm -f /out/film; blood build film.main --release -o /out/film >/tmp/b 2>&1 || { cat /tmp/b >&2; exit 1; }; s=\$(date +%s%N); /out/film all /out/$1 ${2:-1920} ${3:-25}; echo \"all of it \$(( (\$(date +%s%N) - s) / 1000000 )) ms\"; ls -la /out/$1"
