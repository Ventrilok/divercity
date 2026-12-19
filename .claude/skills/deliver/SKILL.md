---
name: deliver
description: Deliver an epic, one issue or a group of issues autonomously, from assessment to pull requests and a local test site for the owner, then corrections and a draft release.
argument-hint: "<epic or issue numbers> [except <numbers>]"
disable-model-invocation: true
---

# Deliver issues

Arguments: `$ARGUMENTS`. An issue labelled `epic` stands for its open sub-issues
(`gh api repos/Ventrilok/divercity/issues/<n>/sub_issues`); "except N" leaves N out. Any other
number is one issue. Talk to the owner in French, in plain words (see the global CLAUDE.md). Everything written on
GitHub is in English.

The owner stops the run at three pauses only: plan approval, local testing, release. Stop earlier only for a decision
that is the owner's (product, look, behaviour, security, database, a new dependency). At every pause or block, send a
`PushNotification` (one line: what the owner must do), then the summary in chat. If it answers "not sent (Remote
Control inactive)", tell the owner once, at the first pause, to type `/remote-control` with the Claude app open on the
phone.

## Rules for the whole run

- One issue is one branch, one worktree and one pull request, always based on and aimed at `main`. Never stack pull
  requests. Issues that only touch the same files are still built in parallel from `main`; their conflicts are
  settled at step 6. An issue that needs another one's code waits until that pull request is merged, then is built
  during step 6.
- Branch names: `fix/<n>-<slug>` for a bug, `feature/<n>-<slug>`, `docs/<n>-<slug>`, `chore/<n>-<slug>` otherwise.
  Worktrees live in `.claude/worktrees/<n>-<slug>`.
- Build only what the issue decides. An addition or an out-of-scope idea goes in the pull request's "Out of scope"
  section, never in the code. A spec that adds behaviour beyond the issue lists the additions for the owner's yes.
- Pull requests stay under 400 changed lines. SQL and RLS go in their own pull request: the owner reads them line by
  line, each rule explained in the description.
- Before any commit on an existing pull request branch, run `gh pr view <n> --json state`. If it is merged, branch
  again from `origin/main` and open a new pull request.
- Never `supabase db reset` the local stack (the owner's test data lives there): apply new migrations with
  `supabase migration up`.
- End-to-end scenarios run one at a time across the whole Mac, other sessions included: they share the local stack and
  port 4173. Always run them with `bash .claude/skills/deliver/e2e.sh [playwright arguments]` from the worktree, in the
  background: it waits for its turn. A lock left by a stopped run names its process in `.superpowers/e2e.lock/owner`:
  remove it only once that process is gone. Two runs that overlapped prove nothing: discard both.
- Repeat a scenario with `--repeat-each=<n> --workers=1`: in parallel, the repeats make pins and sites of the same name.
- The local stack reads `supabase/` (config, e-mail templates) from the folder it was started in. Restart it
  (`supabase stop`, then `supabase start`) from a pull request's worktree only to test that branch's config, and from
  the 5173 preview (`.claude/worktrees/step-1`) again once it is merged, before that worktree is removed.
- The owner merges and publishes. `.claude/hooks/guard.sh` refuses the owner-only commands: take the route it names.
  Write pull request and comment bodies to a file in the ledger with the file-writing tool, not a shell heredoc, and
  pass `--body-file`: the guard reads the whole command text, so a body that names an owner-only command is refused.
- A CI job that fails on infrastructure (runner network, Docker start, tile download timeout) is rerun once with
  `gh run rerun <run id> --failed` before any investigation. A second failure is investigated.
- A test that fails twice with the same value (the same distance, the same count) is a bug, not a flake, even when it
  passes alone or on retry. Use superpowers:systematic-debugging and reproduce it by slowing the step it depends on
  (a pause between two key presses, a slower network) before calling it timing noise.
- Run each `git` command that writes (push, worktree, branch, merge, commit) as a command of its own, never chained
  with `;`, `&&` or `|`. The owner's personal approval rules read the whole line: a branch push followed by
  `gh pr create --base main`, or any ` -f` / `--force` further on the line, stops the run on a prompt.
- Never force: remove a worktree with plain `git worktree remove <path>` (the links to `node_modules`, `public/tiles`
  and `.env.local` are ignored, so a clean worktree goes without `--force`). If git refuses, look at what is left
  instead of forcing.
- Long-running commands (`npm run dev`, `caffeinate`) run in the background; stop them by their own process id.
- Keep the Mac awake during the run: `caffeinate -ims` in the background, stopped at the end.
- On the owner's Mac, `cp` asks before overwriting, even with `-f`, and the run hangs on the hidden prompt. Restore a
  tracked file with `git checkout -- <file>`, copy with `command cp`.
- Ledger: `.superpowers/deliver/<first issue>/progress.md` in the main checkout, one line per step done, so a new
  session can resume.

## 1. Assess

For each issue, read the body and comments (`gh issue view <n> --comments`) and the code it names. An issue is
ready when it states the change (a "Decision" or acceptance criteria) and how to check it. Note per issue: files
touched, visible to divers or not, database or not, how the owner can test it locally, what can only be checked after
a release.

- Use ponytail: the smallest complete change.
- An issue that is not ready goes back to the owner with questions and a recommendation (superpowers:brainstorming,
  one question at a time). The other issues go on.
- Note real dependencies (an issue needs another's code) and files shared between issues.
- Database issues: load the `supabase` and `supabase-postgres-best-practices` skills when installed.

## 2. Plan — pause

Write the detailed task plan with superpowers:writing-plans into the ledger folder (not committed). Then reread it with
ponytail, issue by issue: remove every task, option, abstraction or file the issue does not ask for, and reuse what the
codebase already has. Keep the tests, and the checks on security, data loss and accessibility.

Then post the plan for the owner as a GitHub comment: on the epic, on the issue when there is one, or on the first issue
of a group with a link from the others. The comment has:

- One row per issue: branch, dependency, model, how it is checked, what the owner will test ("only after a release" is a
  valid answer for deployment and CI changes).
- The approach per issue, in two or three plain sentences without code identifiers: what changes, how it will be done,
  and the simpler or heavier option set aside, with the reason. When there was no real alternative, say so instead of
  inventing one.
- The risks, and the owner's open questions.

Notify, summarise in chat in French (the approach of each issue included), and wait for "go" or corrections.

## 3. Build

Move each issue to "In progress" in the GitHub project (DiverCity, number 4). For each issue without a pending
dependency, create a worktree from a fresh `origin/main` (superpowers:using-git-worktrees; symlink `node_modules`,
`public/tiles` and `.env.local` from the main checkout, never copy or read `.env.local`) and dispatch one agent per issue in parallel
(superpowers:dispatching-parallel-agents). Use `sonnet` for documentation and one-line configuration, `opus` for code.
Name the model this way in the plan and in chat, never "the main model".

Each agent's brief holds: the issue text, its tasks from the plan, the worktree path, and these instructions:

- Follow superpowers:subagent-driven-development and superpowers:test-driven-development. Work in ponytail full mode:
  the smallest complete change, every caller and test it breaks updated.
- Follow CLAUDE.md and `.claude/rules/`. On a failure, superpowers:systematic-debugging before any fix.
- In text (docs, README), match the voice of the surrounding text: same person, same tone.
- Run `npm run check` (and `supabase test db` or `pytest pipeline` when touched). Do not run the end-to-end
  scenarios, do not push.
- Commit with Conventional Commits and the attribution lines. Report what changed, what was checked, what was not.

When an agent returns, in its worktree, one issue at a time:

1. superpowers:verification-before-completion: run `npm run check` yourself; run the end-to-end scenarios when
   `git diff --name-only origin/main | bash .github/scripts/touches-site.sh` says the site is touched, except when the
   change is only in `.github/workflows/`: CI runs them there.
2. Review with ponytail-review, plus /security-review when the issue touches accounts, SQL, RLS or secrets. Fix what
   is real, then check again.
3. Push, open the pull request against `main` with `Closes #<n>`, a short summary, how it was checked, what the owner
   should test, and "Out of scope" when needed. Move the issue to "In review".

## 4. Local test site — pause

When `touches-site.sh` says no pull request of the run touches the site (documentation, rules), build no test site:
notify, and give the owner the pull requests to read on GitHub, with what to look at in each. Wait.

Otherwise, build a test branch that is never pushed: a worktree `.claude/worktrees/deliver-test` on `deliver/test-<first issue>`
from `origin/main`, merging every pull request branch of the run. Apply new migrations locally, then start
`npm run dev -- --port <free port from 5181>`. For visible changes, take screenshots on phone, tablet and desktop with
Claude in Chrome and fix what is broken before handing over. Chrome may refuse to resize to phone or tablet: then take
them with a short Playwright script on the test site (390, 820 and 1280 px wide).

The first test site already works on the phone. An issue split by screen size is handed over once every size is built,
not one size at a time.

Notify, then give the owner the address and a checklist in French: per issue, what to do on screen and what to expect.
Wait.

## 5. Corrections

Handle each remark with superpowers:receiving-code-review: check it against the code before agreeing. Find which
pull request it belongs to, fix it in that worktree (check the pull request is still open first), run the step 3
checks, push, then merge the branch again into the test branch so the site reloads. A remark that asks for something
new becomes a proposed issue for the owner, not code. Loop until the owner is satisfied.

## 6. Merges

The owner merges each pull request. After each merge: bring the other open pull requests up to date with
`git merge origin/main` (never rebase or force-push), resolve purely mechanical conflicts and explain the others,
run `npm run check`, push at once (GitHub shows the pull request in conflict until the merge is pushed, and CI runs the
end-to-end scenarios), then run them locally too when the merge brought site changes. Move merged issues to "Done", and the epic when all its issues are closed. Remove the worktrees of
merged pull requests. Move the 5173 preview (`.claude/worktrees/step-1`) to `origin/main` if its status is clean.

Pull requests checked one by one can break each other once all are merged, whatever the order. After the owner's
merges, run `npm run check` on `origin/main`; if it fails, fix it at once in a new pull request from `origin/main`.
Commits planned for after a merge go in that same kind of pull request when their target is already merged.

## 7. Release — pause

When every pull request is merged: stop `caffeinate` and the test server, remove the test worktree, then prepare a
draft release pinned to the latest `main` commit (`--target` takes the full commit id, not a short one), notes in English for divers ("New", "Fixes"). Notify. List the
checks that only a live release can make. Never publish it. When nothing the site serves or the release deploys has
changed (documentation, rules), prepare no release: say so, the owner can still ask for one.

## Wrap-up

In the ledger and in chat: ponytail-debt on the changed files (shortcuts left behind), and a short retrospective
(what blocked, what the owner had to correct, what to change in this skill). A change to this skill is its own pull
request.
