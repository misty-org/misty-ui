#!/usr/bin/env bash
# Builds opendoc's engine for the page (`casual-doc-wasm`) into docs/pkg, as opendoc's webapp/build.sh does.
# Usage: scripts/build_engine.sh <path to an opendoc checkout at the ported commit>
set -euo pipefail
src="$(cd "$1" && pwd)"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
target="${CARGO_TARGET_DIR:-$src/target}"
version="$(grep -A1 'name = "wasm-bindgen"$' "$src/Cargo.lock" | sed -n 's/version = "\(.*\)"/\1/p')"
command -v wasm-bindgen >/dev/null || cargo install wasm-bindgen-cli --version "$version" --locked
(cd "$src" && CARGO_TARGET_DIR="$target" CARGO_PROFILE_RELEASE_OPT_LEVEL=z \
  cargo build -p casual-doc-wasm --release --target wasm32-unknown-unknown --lib)
wasm-bindgen --target web --out-dir "$here/pkg" "$target/wasm32-unknown-unknown/release/casual_doc_wasm.wasm"
(cd "$src" && RUSTUP_TOOLCHAIN=1.96.0 RUSTFLAGS="${RUSTFLAGS:+$RUSTFLAGS }-C target-feature=+simd128" \
  CARGO_TARGET_DIR="$target-pdf" CARGO_PROFILE_RELEASE_OPT_LEVEL=z \
  cargo build -p casual-doc-wasm-pdf --release --target wasm32-unknown-unknown --lib)
wasm-bindgen --target web --out-dir "$here/pkg-pdf" --out-name casual_doc_wasm_pdf \
  "$target-pdf/wasm32-unknown-unknown/release/casual_doc_wasm_pdf.wasm"
