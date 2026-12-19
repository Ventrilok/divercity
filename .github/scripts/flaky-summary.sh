#!/usr/bin/env bash
# Prints one Markdown line per scenario that passed on its second try, from Playwright's JSON report ($1).
# Prints nothing when there is none, or when Playwright stopped before writing the report.
set -euo pipefail
[ -e "$1" ] || exit 0
# A title is free text: a code span, fenced by more backticks than it holds, shows it as is.
jq --raw-output '
  .. | .specs? | .[]? | . as $spec | .tests[] | select(.status == "flaky")
  | "\($spec.file):\($spec.line) › \($spec.title)" as $name
  | ("`" * (([$name | scan("`+") | length] | max // 0) + 1)) as $fence
  | "- Passed on the second try (\(.projectName)): \($fence) \($name | gsub("\\s+"; " ")) \($fence)"
' "$1"
