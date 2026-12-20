#!/bin/sh
# Compare a Lambda harness in a PolyWorld checkout with its JavaScript mirror.
#   POLYWORLD_ROOT=<checkout> LAMBDA_ROOT=../Lambda tests/parity.sh plant 407,1800 [tolerance]
# Harness names: plant (presets by number). STAGE sets the bloom stage.
# The Lambda harness (tests/lambda/) is copied into the checkout's ignored
# home_flora/temp folder.
set -eu
name=$1; ids=${2:-}; tol=${3:-1e-6}
here=$(cd "$(dirname "$0")" && pwd)
source=$(cd "${POLYWORLD_ROOT:?set POLYWORLD_ROOT to a PolyWorld checkout}" && pwd)
lambda=$(cd "${LAMBDA_ROOT:?set LAMBDA_ROOT to a built Lambda checkout}" && pwd)
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$source/home_flora/temp"
# The harnesses name PolyWorld's Plant folder plant/. In the checkout it may
# carry a version number (the last one with a catalogue), and its modules
# find their data through <FOLDER>_ROOT. <FOLDER>_SERIAL paints the atlas
# on the calling thread.
plant=plant
for d in "$source"/plant*/; do [ -f "$d/catalog.ls" ] && plant=$(basename "$d"); done
prefix=$(echo "$plant" | tr a-z A-Z)
sed "s/~~\.~~\.plant\./~~.~~.$plant./g" "$here/lambda/h_$name.ls" > "$source/home_flora/temp/h_$name.ls"
(cd "$source/home_flora" &&
  LAMBDA_HOME="$lambda/lmd" LAMBDA_TEMP_DIR="$PWD/temp" LAMBDA_LOG_DIR="$PWD/temp" MEMTRACK_MODE=OFF \
  env "${prefix}_ROOT=$source/$plant" "${prefix}_SERIAL=1" FLORA_V2=1 FLORA_FIT="$PWD/temp/parity_fit.json" IDS="$ids" \
  "$lambda/lambda.exe" run --no-log "temp/h_$name.ls" > "$out/lambda.json")
node "$here/harness/$name.mjs" "$ids" > "$out/js.json"
node "$here/compare.mjs" "$out/lambda.json" "$out/js.json" "$tol"
