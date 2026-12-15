#!/usr/bin/env bash
# Self-check of touches-site.sh: which changed paths let a pull request skip the end-to-end scenarios.
set -u
script="$(dirname "$0")/touches-site.sh"
failed=0

expect() {
  local wanted=$1 paths=$2 got=off
  if printf '%b' "$paths" | bash "$script"; then got=site; fi
  if [ "$got" != "$wanted" ]; then
    echo "expected $wanted, got $got for: $paths"
    failed=1
  fi
}

expect off 'docs/architecture.md\n'
expect off 'README.md\nCLAUDE.md\n.claude/rules/clean-code.md\n'
expect off 'docs/superpowers/plans/x.md\ndocs/img.png\n'
expect off '.github/ISSUE_TEMPLATE/user_story.md\n.github/ISSUE_TEMPLATE/config.yml\n'
expect site 'src/App.tsx\n'
expect site 'docs/a.md\nsrc/i18n/fr.ts\n'
expect site 'src/info/notes.md\n'
expect site '.github/workflows/ci.yml\n'
expect site '.github/ISSUE_TEMPLATE/a.md\n.github/scripts/touches-site.sh\n'
expect site 'e2e/about.spec.ts\n'
expect site ''
exit $failed
