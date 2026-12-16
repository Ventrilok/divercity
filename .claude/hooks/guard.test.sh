#!/usr/bin/env bash
# Self-check of guard.sh: the owner-only commands are refused, the everyday ones go through.
set -u
hook="$(dirname "$0")/guard.sh"
repo=$(mktemp -d)
git -C "$repo" init -q -b main
failed=0

expect() {
  local wanted=$1 cmd=$2 cwd=${3:-} got=allow
  jq -n --arg c "$cmd" --arg d "$cwd" '{tool_input: {command: $c}, cwd: $d}' | bash "$hook" 2>/dev/null
  [ $? -eq 2 ] && got=block
  if [ "$got" != "$wanted" ]; then
    echo "expected $wanted, got $got for: $cmd"
    failed=1
  fi
}

expect block 'git push origin main'
expect block 'git push origin HEAD:main'
expect block 'cd x && git push -u origin refs/heads/main'
expect block 'git push --force origin fix/x'
expect block 'git push -f'
expect block 'git push --force-with-lease origin fix/x'
expect block 'git push origin +fix/x'
expect block 'git push --tags'
expect block 'git push origin v1.2.0'
expect block 'git push' "$repo"
expect block 'gh pr merge 12 --squash'
expect block 'gh api -X PUT repos/o/r/pulls/12/merge'
expect block 'gh release create v1.2.0 --notes x'
expect block 'gh release edit v1.2.0 --draft=false'
expect block 'supabase db push'
expect block 'supabase migration repair --status applied 1'
expect block 'supabase functions deploy hello'
expect block 'supabase secrets set A=1'
expect block 'supabase db reset --linked'
expect block 'supabase db reset'
expect block 'git -C ../x push origin main'
expect block 'cd a && gh  pr merge 3'
expect block 'curl https://abc.supabase.co/rest/v1/pins'

expect allow 'git push -u origin fix/170-atomic-deploy'
expect allow 'git push'
expect allow 'git log main && git push origin fix/x'
expect allow 'git merge origin/main'
expect allow 'gh pr create --base main --title x'
expect allow 'gh pr view 12 --json state'
expect allow 'gh release create v1.2.0 --draft --target abc'
expect allow 'supabase start'
expect allow 'supabase test db'
expect allow 'npm run check'
expect allow 'gh pr create --body-file /tmp/b.md --title "fix: let previous reads merge"'
expect allow 'gh issue comment 199 --body "the project will merge later"'
expect allow 'supabase migration up'
expect allow 'ls'

rm -rf "$repo"
exit $failed
