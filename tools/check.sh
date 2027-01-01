#!/usr/bin/env bash
# Everything that must hold before a commit: types, tests, schema files, the samples in tests/, and the same file twice.
set -euo pipefail
cd "$(dirname "$0")/.."
B=tools/blood.sh
mkdir -p out/check
tools/viewer.sh out/check/viewer.txt; cmp -s out/check/viewer.txt src/viewer.blood || { echo "src/viewer.blood is old: run tools/viewer.sh"; exit 1; }
$B blood check
$B blood test --timeout 90
$B blood build --release -o target/bloodrig
tools/wasm.sh target/bloodrig.wasm
cmp target/bloodrig.wasm web/bloodrig.wasm || { echo "web/bloodrig.wasm is old: run tools/wasm.sh"; exit 1; }
mkdir -p out/check
RECIPES=$(ls tests/*.json)
$B env RECIPES="$(echo $RECIPES)" bash -euc '
  for k in character outfit monster creature thing skill; do ./target/bloodrig schema $k > out/check/$k.json; cmp out/check/$k.json schema/$k.schema.json || { echo "schema/$k.schema.json is old: tools/blood.sh ./target/bloodrig schema $k > schema/$k.schema.json"; exit 1; }; done
  for f in $RECIPES; do
    n=$(basename "$f" .json)
    c=build; grep -q "\"layers\"" "$f" && c=skill
    ./target/bloodrig $c "$f" --glb out/check/$n.glb --hero out/check/$n.png --hero-size 256 >/dev/null
    ./target/bloodrig $c "$f" --glb out/check/again.glb >/dev/null
    cmp out/check/$n.glb out/check/again.glb
  done
  ./target/bloodrig check $RECIPES >/dev/null || { ./target/bloodrig check $RECIPES | grep -v "fine$"; exit 1; }
  ./target/bloodrig build tests/person.json --wear tests/axe.json --glb out/check/worn.glb >/dev/null
  rm -f out/check/again.glb'
tools/validate-glb.sh out/check/*.glb
rm -rf out/check
echo "all good"
