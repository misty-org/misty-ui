#!/usr/bin/env bash
# Builds openpresent's engine for the page (`casual-slide-wasm`) into slides/pkg.
# Usage: scripts/build_engine.sh <path to an openpresent checkout at the ported commit>
set -euo pipefail
src="$(cd "$1" && pwd)"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
target="${CARGO_TARGET_DIR:-$src/target}"
version="$(grep -A1 'name = "wasm-bindgen"$' "$src/Cargo.lock" | sed -n 's/version = "\(.*\)"/\1/p')"
wbg="$(command -v wasm-bindgen || true)"
if [[ -z "$wbg" ]] || [[ "$("$wbg" --version)" != "wasm-bindgen $version" ]]; then
  root="${TMPDIR:-/tmp}/wasm-bindgen-$version"
  wbg="$root/bin/wasm-bindgen"
  if [[ ! -x "$wbg" ]]; then
    cargo install wasm-bindgen-cli --version "$version" --locked --root "$root"
  fi
fi
(cd "$src" && CARGO_TARGET_DIR="$target" CARGO_PROFILE_RELEASE_OPT_LEVEL=z \
  cargo build -p casual-slide-wasm --release --target wasm32-unknown-unknown --lib)
"$wbg" --target web --out-dir "$here/pkg" "$target/wasm32-unknown-unknown/release/casual_slide_wasm.wasm"
