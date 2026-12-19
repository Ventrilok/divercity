#!/usr/bin/env bash
# Self-check of fetch-tiles.sh in a temporary directory, with a curl that only logs its call and writes "deep".
set -eu
script="$(cd "$(dirname "$0")" && pwd)/fetch-tiles.sh"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
cd "$dir"
mkdir -p .github bin public/tiles/lake
cat > bin/curl <<'STUB'
#!/usr/bin/env bash
echo "$*" >> calls
while [ "$1" != --output ]; do shift; done
printf deep > "$2"
STUB
chmod +x bin/curl
export PATH="$dir/bin:$PATH"
printf deep > public/tiles/lake/depth.pmtiles
sha256sum public/tiles/lake/depth.pmtiles > .github/tiles.sha256

fail() {
  echo "$1"
  cat output
  exit 1
}

bash "$script" > output 2>&1 || fail "right tiles were refused"
[ ! -e calls ] || fail "right tiles were downloaded again"

printf deeq > public/tiles/lake/depth.pmtiles
! bash "$script" > output 2>&1 || fail "altered tiles were accepted"
grep -q '^::error::The map tiles do not match' output || fail "altered tiles gave no clear message"

rm -r public
bash "$script" > output 2>&1 || fail "missing tiles were not fetched"
grep -q 'https://divercity.me/tiles/lake/depth.pmtiles$' calls || fail "missing tiles were fetched from elsewhere"

printf '#!/usr/bin/env bash\nexit 28\n' > bin/curl
rm -r public
! bash "$script" > output 2>&1 || fail "a failed download was accepted"
