#!/bin/bash
# Runs the end-to-end scenarios of the current worktree, alone on this Mac: every session shares the local stack and
# port 4173, where Playwright would reuse the site another branch has built.
# Usage, from the worktree: bash .claude/skills/deliver/e2e.sh [playwright arguments]
common=$(git rev-parse --path-format=absolute --git-common-dir) || exit 1
lock="$(dirname "$common")/.superpowers/e2e.lock"
mkdir -p "$(dirname "$lock")"
until mkdir "$lock" 2>/dev/null; do sleep 5; done
# The owner's file keeps another session's `rmdir` from freeing a lock that is not its own.
echo "$$ $PWD" >"$lock/owner"
trap 'rm "$lock/owner" && rmdir "$lock"' EXIT
trap 'exit 130' INT TERM
while lsof -nP -iTCP:4173 -sTCP:LISTEN >/dev/null; do sleep 3; done
npx playwright test --reporter=line "$@"
