#!/usr/bin/env bash
# Self-check of flaky-summary.sh on reports cut down from the ones Playwright 1.65 writes.
set -eu
script="$(cd "$(dirname "$0")" && pwd)/flaky-summary.sh"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT

expect() {
  local wanted=$1 report=$2 got
  got=$(bash "$script" "$report")
  if [ "$got" != "$wanted" ]; then
    printf 'for %s\nexpected: %s\ngot:      %s\n' "$report" "$wanted" "$got"
    exit 1
  fi
}

cat > "$dir/mixed.json" <<'JSON'
{"suites": [{"title": "pins.spec.ts", "specs": [
  {"title": "passes", "file": "pins.spec.ts", "line": 2, "tests": [{"projectName": "phone", "status": "expected"}]}
], "suites": [{"title": "outer", "specs": [], "suites": [{"title": "inner", "specs": [
  {"title": "a | « lac »\n``b`` <b>c</b> *d*", "file": "pins.spec.ts", "line": 5,
    "tests": [{"projectName": "phone", "status": "flaky"}]},
  {"title": "always fails", "file": "pins.spec.ts", "line": 9,
    "tests": [{"projectName": "phone", "status": "unexpected"}]},
  {"title": "plain", "file": "pins.spec.ts", "line": 12, "tests": [{"projectName": "phone", "status": "flaky"}]}
]}]}]}]}
JSON
expect '- Passed on the second try (phone): ``` pins.spec.ts:5 › a | « lac » ``b`` <b>c</b> *d* ```
- Passed on the second try (phone): ` pins.spec.ts:12 › plain `' "$dir/mixed.json"

echo '{"suites": [{"title": "a.spec.ts", "specs": [
  {"title": "passes", "file": "a.spec.ts", "line": 2, "tests": [{"projectName": "phone", "status": "expected"}]}
]}]}' > "$dir/clean.json"
expect '' "$dir/clean.json"

expect '' "$dir/missing.json"
