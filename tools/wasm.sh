#!/usr/bin/env bash
# The engine for web pages and games: web/bloodrig.wasm, used by web/bloodrig.js.
set -euo pipefail
cd "$(dirname "$0")/.."
# what the page gives is not there yet when it is linked
tools/blood.sh bash -euc 'printf "#!/bin/sh\nexec wasm-ld-20 --allow-undefined \"\$@\"\n" > /tmp/wasm-ld && chmod 755 /tmp/wasm-ld
  BLOOD_WASM_LD=/tmp/wasm-ld blood build --release --target wasm32-unknown-unknown --emit cdylib -o "${0:-web/bloodrig.wasm}"' "${1:-web/bloodrig.wasm}"
