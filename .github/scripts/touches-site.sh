#!/usr/bin/env bash
# Reads changed paths, one per line. Exits 0 when one of them can change the site, 1 when all are documentation
# or instructions. No path at all counts as a site change: when in doubt, the scenarios run.
off_site='^(docs/|\.claude/|\.github/ISSUE_TEMPLATE/|[^/]+\.md$)'
paths=$(grep -v '^$')
[ -z "$paths" ] && exit 0
grep -qvE "$off_site" <<<"$paths"
