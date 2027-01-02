#!/usr/bin/env bash
# check.sh [story.json [SHAPE]]: the whole film without drawing. What is wrong in the story, who misses whom, whose head is out of the picture, which text does not fit?
here="$(cd "$(dirname "$0")" && pwd)"; . "$here/story.sh"
S=; if [[ "$1" == *.json ]]; then story "$1"; shift; fi
mkdir -p "$here/../out/film"; cd "$here"; ./blood.sh sh -c "$build; /out/film $S check ${S:+/out/none - - ${1:-}}" > ../out/film/check.txt 2>&1
n=$(grep -c 'cm in\|wrong:' ../out/film/check.txt)
if [ -n "$S" ]; then cat ../out/film/check.txt; grep -q "pictures of" ../out/film/check.txt && [ "$n" -eq 0 ]; exit; fi
grep -q "pictures of" ../out/film/check.txt || { echo "it did not get to the end:"; tail -12 ../out/film/check.txt; exit 1; }
echo "$n moments"; grep 'cm in\|wrong:' ../out/film/check.txt | cut -c1-120 | awk "NR%${1:-1}==0" | head -40
[ "$n" -eq 0 ]
