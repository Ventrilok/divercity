#!/usr/bin/env bash
# Downloads the map tiles listed in .github/tiles.sha256 that are missing, then checks them all. Runs from the
# repository root.
set -euo pipefail
while read -r _ file; do
  [ -e "$file" ] && continue
  mkdir -p "$(dirname "$file")"
  curl --fail --silent --show-error --location --retry 3 --retry-all-errors --connect-timeout 20 --output "$file" \
    "https://divercity.me/${file#public/}"
done < .github/tiles.sha256

if ! sha256sum --check .github/tiles.sha256; then
  echo "::error::The map tiles do not match .github/tiles.sha256. If they were replaced on purpose, update that file."
  exit 1
fi
