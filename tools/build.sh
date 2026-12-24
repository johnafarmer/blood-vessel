#!/bin/sh
# Compiles the Blood sources into web/ocean.wasm and stamps it with what it was built from. Needs Blood 0.0.21 and Clang and lld 19 or newer.
set -eu
cd "$(dirname "$0")/../blood"
blood check
export BLOOD_WASM_LD="$PWD/../tools/link.sh"
blood build doors --target wasm32-unknown-unknown --emit cdylib --opt 3 -o ../web/ocean.wasm
node ../tools/stamp.mjs
