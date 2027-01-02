#!/usr/bin/env bash
# blood.sh <command…>: Blood with the graphics chip, in a container without network
set -euo pipefail
cd "$(dirname "$0")/.."; C=/dev/shm/bloodrig_cache; mkdir -p -m 700 $C out/film
exec docker run --rm -i --network none --user "$(id -u):$(id -g)" --group-add "$(stat -c %g /dev/dri/renderD128)" --device /dev/dri --cap-drop ALL --security-opt no-new-privileges:true --cpus "${CPUS:-6}" --memory 4g --shm-size 512m -e HOME=/tmp -e BLOOD_CACHE_DIR=/cache -e MESA_SHADER_CACHE_DIR=/cache/mesa -v "$C:/cache" -v "$PWD/film/workspace.in:/ws/workspace.blood:ro" -v "$PWD:/ws/bloodrig" -v "$PWD/film:/ws/film" -v "$PWD/out/film:/out" ${STORY_DIR:+-v "$STORY_DIR:/story:ro"} -w /ws bloodrig-film:0.0.25 "$@"
