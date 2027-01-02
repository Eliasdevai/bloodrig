# for make.sh, look.sh and check.sh
# the story, seen from inside the container
story() { S=$(realpath "$1"); export STORY_DIR=$(dirname "$S"); S=/story/$(basename "$S"); }
# only when something of the program changed: a story alone needs no compiler
build='[ -x /out/film ] && [ -z "$(find /ws/film/src /ws/bloodrig/src /ws/film/package.blood /ws/bloodrig/package.blood -newer /out/film -print -quit)" ] || { rm -f /out/film; blood build film.main --release -o /out/film >/tmp/b 2>&1 || { cat /tmp/b >&2; exit 1; }; }'
