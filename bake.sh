#!/usr/bin/env bash
# Optional scene rebuild. The browser uses the checked-in model by default.
set -euo pipefail
cd "$(dirname "$0")"
samples="${1:-144}"
if ! [[ "$samples" =~ ^[0-9]+$ ]] || ((samples < 2 || samples > 4096)); then
    echo "Usage: bash bake.sh [samples in 2..4096]" >&2
    exit 2
fi
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
"${CXX:-g++}" -std=c++17 -O3 -ffast-math -fopenmp model/bake.cpp "${EMBREE_LIB:--l:libembree4.so.4}" -o "$tmp/bake"
node model/house.cjs > "$tmp/mesh.bin"
"$tmp/bake" "$samples" < "$tmp/mesh.bin" > "$tmp/home.bin"
gzip -n -6c "$tmp/home.bin" > "$tmp/home.gz"
gzip -t "$tmp/home.gz"
mv "$tmp/home.gz" dist/home.gz
du -h dist/home.gz
