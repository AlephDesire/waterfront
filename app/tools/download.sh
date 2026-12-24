#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p tmp
for area in '20.438,44.799,20.4585,44.8065' '20.438,44.8065,20.4585,44.8125'
do
  curl -fsSL --retry 2 -A 'WaterfrontDistrict/1.0 (small district map)' "https://api.openstreetmap.org/api/0.6/map?bbox=$area" -o "tmp/$area.part"
  mv "tmp/$area.part" "tmp/$area.osm"
done
