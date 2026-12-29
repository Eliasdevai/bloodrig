#!/usr/bin/env bash
# The fixed test of what an AI makes of the guide: tools/prompts/run.sh OUT [numbers...] ; LOOK=1 lets it look at its work once.
# Every prompt is a call to the AI that costs money: do not run it for fun.
set -uo pipefail
cd "$(dirname "$0")/../.."
OUT=$1; shift; mkdir -p "$OUT"
while IFS='|' read -r n text; do
  [[ $# -gt 0 && ! " $* " == *" $n "* ]] && continue
  ( mkdir -p "$OUT/$n"; ./target/bloodrig make "$text" --look "${LOOK:-0}" --out "$OUT/$n" > "$OUT/$n/log.txt" 2>&1 ) &
  while [[ $(jobs -r | wc -l) -ge 4 ]]; do sleep 1; done
done < tools/prompts/list.txt
wait
