#!/usr/bin/env bash
# Validate one or more .glb files with the official Khronos glTF-Validator.
# Fails on any glTF 2.0 spec error (numErrors > 0).
# Uses `gltf_validator` in PATH when installed, or the local ai-sandbox Node package when present.
# Pass --require to fail if no validator is available on this machine.
set -euo pipefail

REQUIRE=0
if [[ "${1:-}" == "--require" ]]; then
  REQUIRE=1
  shift
fi

if [[ $# -eq 0 ]]; then
  echo "Usage: $0 [--require] <file.glb> ..." >&2
  exit 2
fi

if command -v gltf_validator >/dev/null 2>&1; then
  BAD=0
  for f in "$@"; do
    out="$(gltf_validator -o - "$f" 2>/dev/null || true)"
    errs="$(printf '%s' "$out" | sed -n 's/.*"numErrors":[[:space:]]*\([0-9]*\).*/\1/p' | head -n 1)"
    warns="$(printf '%s' "$out" | sed -n 's/.*"numWarnings":[[:space:]]*\([0-9]*\).*/\1/p' | head -n 1)"
    printf 'gltf-validator: %-24s errors=%s warnings=%s\n' "$(basename "$f")" "${errs:-?}" "${warns:-?}"
    if [[ "${errs:-1}" != "0" ]]; then
      BAD=1
    fi
  done
  exit "$BAD"
fi

if command -v docker >/dev/null 2>&1 && docker ps --format '{{.Names}}' 2>/dev/null | grep -qx ai-sandbox \
   && docker exec ai-sandbox test -d /tmp/gltfv/node_modules/gltf-validator 2>/dev/null; then
  STAGE="$(mktemp -d "${TMPDIR:-/tmp}/bloodrig-val.XXXXXX")"
  trap 'rm -rf "$STAGE"' EXIT
  for f in "$@"; do
    cp -f "$f" "$STAGE/$(basename "$f")"
  done
  tar -C "$STAGE" -cf - . | docker exec -i ai-sandbox bash -euc '
    D="$(mktemp -d /tmp/bloodrig-val.XXXXXX)"
    trap "rm -rf \"$D\"" EXIT
    tar -C "$D" -xf -
    node -e '\''
      const fs = require("fs");
      const path = require("path");
      const validator = require("/tmp/gltfv/node_modules/gltf-validator");
      (async () => {
        const dir = process.argv[1];
        const files = fs.readdirSync(dir).filter(f => f.endsWith(".glb")).sort();
        let bad = 0;
        for (const f of files) {
          const data = fs.readFileSync(path.join(dir, f));
          const report = await validator.validateBytes(new Uint8Array(data));
          const { numErrors, numWarnings } = report.issues;
          console.log(`gltf-validator: ${f.padEnd(28)} errors=${numErrors} warnings=${numWarnings}`);
          if (numErrors > 0) {
            bad++;
            for (const m of report.issues.messages.filter(x => x.severity === 0).slice(0, 10)) {
              console.error(`  [ERROR] ${m.code}: ${m.message} (${m.pointer || ""})`);
            }
          }
        }
        process.exit(bad ? 1 : 0);
      })();
    '\'' "$D"
  '
  exit $?
fi

if [[ "$REQUIRE" -eq 1 ]]; then
  echo "gltf-validator not found (install Khronos gltf_validator in PATH)." >&2
  exit 1
fi
echo "gltf-validator: skipped (install Khronos gltf_validator in PATH to enable)"
