#!/usr/bin/env bash
# PreToolUse hook: refuses the shell commands that only the owner may run, so an unattended run takes the allowed
# route (a branch, a pull request, a draft release) instead of waiting on a permission prompt or going ahead.
# Exit 2 blocks the command; stderr tells Claude why.
set -u
input=$(cat)
cmd=$(jq -r '.tool_input.command // empty' <<<"$input")
cwd=$(jq -r '.cwd // empty' <<<"$input")
[ -z "$cmd" ] && exit 0

refuse() {
  echo "Blocked by .claude/hooks/guard.sh: $1" >&2
  exit 2
}

# Commands are matched from their name ("gh pr merge", not "pr" anywhere) and one shell segment at a time, so
# "git log main && git push origin fix/x" is not a push to main. Text in a --body can still match: use --body-file.
seg='[^|;&]*'
has() { grep -Eq -- "$1" <<<"$cmd"; }
git_push='git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?[[:space:]]+push'

if has "$git_push"; then
  has "${git_push}${seg}([[:space:]:+]|refs/heads/)(main|master|develop)([[:space:]]|$|[;&|])" &&
    refuse "pushing to main goes through a pull request. Push your own branch instead."
  has "${git_push}${seg}([[:space:]]-f([[:space:]]|$)|--force|[[:space:]]\+[^[:space:]])" &&
    refuse "force-pushing needs the owner's approval. Add a commit, or merge origin/main into the branch."
  has "${git_push}${seg}(--tags|--follow-tags|refs/tags/|[[:space:]]v[0-9])" &&
    refuse "tags are pushed only when the owner publishes a release."
  if [ -n "$cwd" ] && has "${git_push}([[:space:]]+(-u|--set-upstream|origin))*[[:space:]]*($|[;&|])"; then
    branch=$(git -C "$cwd" symbolic-ref --short HEAD 2>/dev/null)
    case "$branch" in main | master | develop) refuse "this checkout is on $branch. Create a branch first." ;; esac
  fi
fi

has "gh[[:space:]]+pr[[:space:]]+merge" && refuse "the owner merges pull requests."
has "gh[[:space:]]+api${seg}pulls/[0-9]+/merge" && refuse "the owner merges pull requests."
has "gh[[:space:]]+release[[:space:]]+create" && ! has "gh[[:space:]]+release[[:space:]]+create${seg}--draft" &&
  refuse "releases are created as drafts (--draft); the owner publishes them."
has "gh[[:space:]]+release[[:space:]]+edit${seg}--draft=false" && refuse "the owner publishes releases."

has "supabase[[:space:]]+(db[[:space:]]+push|link|migration[[:space:]]+repair|functions[[:space:]]+(deploy|delete)|secrets|config[[:space:]]+push|projects|storage)" &&
  refuse "this Supabase command reaches the hosted project. Ask the owner."
has "supabase[[:space:]]+${seg}--linked" && refuse "--linked targets the hosted Supabase project. Ask the owner."
has "supabase[[:space:]]+db[[:space:]]+reset" &&
  refuse "resetting the local database wipes the owner's test data. Apply migrations with supabase migration up."
has "supabase\.co" && refuse "calls to the hosted Supabase project need the owner's approval."

exit 0
