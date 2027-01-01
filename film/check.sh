#!/usr/bin/env bash
# check.sh: the whole film without drawing. Who is inside whom, whose head is out of the picture, which text is cut off, who runs too fast?
cd "$(dirname "$0")"; mkdir -p ../out/film; ./blood.sh sh -c "rm -f /out/film; blood build film.main --release -o /out/film >/tmp/b 2>&1 || { cat /tmp/b; exit 1; }; /out/film check" > ../out/film/check.txt 2>&1
grep -q "pictures of" ../out/film/check.txt || { echo "it did not get to the end:"; tail -12 ../out/film/check.txt; exit 1; }
n=$(grep -c 'cm in\|wrong:' ../out/film/check.txt); echo "$n moments"; grep 'cm in\|wrong:' ../out/film/check.txt | cut -c1-120 | awk "NR%${1:-1}==0" | head -40
[ "$n" -eq 0 ]
