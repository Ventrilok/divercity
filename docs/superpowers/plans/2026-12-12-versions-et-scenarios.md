# Versioned releases and faster end-to-end checks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Skip end-to-end scenarios on documentation-only pull requests, run them on three machines when they do
run, and put the site online only when the owner publishes a GitHub release, showing the version on « À propos ».

**Architecture:** A small shell script decides from a list of changed paths whether the site can be affected; the
end-to-end job runs it first and skips its other steps when nothing on the site changed, so the required check still
reports green. The end-to-end job becomes a matrix over the three Playwright sizes, with a final job that keeps the
required name « End-to-end scenarios ». `ci.yml` stops running on pushes to `main` and becomes callable; a new
`release.yml` runs on `release: published`, calls `ci.yml`, then builds with the release tag, pushes migrations and
sends the site. The About page reads the tag from the build environment.

**Tech Stack:** GitHub Actions, bash, Playwright, Vite env variables, React 19, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-versions-et-scenarios-design.md`

## Global Constraints

- Required checks on `main`, names unchanged: « Lint, types, tests », « Pipeline tests », « Database tests »,
  « End-to-end scenarios ». Branch protection is not modified.
- Off-site paths, and only these: `docs/**`, `*.md` at the repository root, `.claude/**`. Any other path runs the
  scenarios. On a release, scenarios always run.
- `--retries=1` stays on CI end-to-end runs.
- Deploy order on release: all four checks, build with the version, `supabase db push`, rsync. Deploys never run
  concurrently (`concurrency: deploy`).
- A deploy refuses to run unless its release is GitHub's latest release.
- Version tags look like `v1.1.0`; the site shows `Version 1.1.0`, the number linking to
  `https://github.com/Ventrilok/divercity/releases/tag/v1.1.0`. No tag at build time: no version line.
- Visible text lives in `src/i18n/`. Files ≤ 200 lines, functions ≤ 50 lines.
- Three pull requests, in order, each from a fresh branch off `main`: `feature/e2e-skip-docs` (Task 1),
  `feature/e2e-three-machines` (Task 2), `feature/release-deploy` (Tasks 3–4). The owner merges.
- Claude never publishes a release or pushes a tag.

## Review Focus

1. A file renamed or moved from `src/` to `docs/`: the site loses a file, so the scenarios must run (use
   `--no-renames` so both paths are listed; self-check case in Task 1).
2. An empty list of changed paths: run the scenarios rather than skip (self-check case in Task 1).
3. A Markdown file below the root (`src/…/notes.md`) or a workflow file: site-affecting (self-check cases in Task 1).
4. One size fails while the two others pass, or the off-site check itself fails: « End-to-end scenarios » must be red
   (Task 2, condition on the final job).
5. Re-running an older release after a newer one was published: the deploy job stops before touching the database
   (Task 4, guard step).

---

### Task 1: Skip scenarios when only off-site files change

**Files:**
- Create: `.github/scripts/touches-site.sh`
- Create: `.github/scripts/touches-site.test.sh`
- Modify: `.github/workflows/ci.yml` (jobs `web` and `e2e`)

**Interfaces:**
- Produces: `bash .github/scripts/touches-site.sh` reads changed paths on stdin, one per line; exit 0 when the site
  can be affected, exit 1 when every path is off-site. Step `scope` in the `e2e` job, output `site` = `true` | `false`.

- [ ] **Step 1: Write the self-check `touches-site.test.sh`**

A bash script with a helper `expect <site|off> <paths>` that pipes `printf '%b'` of the paths into the script and
fails with the case name when the exit code is wrong. Cases:

| Input | Expected |
| --- | --- |
| `docs/architecture.md` | off |
| `README.md\nCLAUDE.md\n.claude/rules/clean-code.md` | off |
| `docs/superpowers/plans/x.md\ndocs/img.png` | off |
| `src/App.tsx` | site |
| `docs/a.md\nsrc/i18n/fr.ts` | site |
| `src/info/notes.md` | site |
| `.github/workflows/ci.yml` | site |
| `e2e/about.spec.ts` | site |
| (empty) | site |

- [ ] **Step 2: Run it, expect failure**

Run: `bash .github/scripts/touches-site.test.sh`
Expected: fails (script missing).

- [ ] **Step 3: Write `touches-site.sh`**

Off-site pattern `^(docs/|\.claude/|[^/]+\.md$)`. Drop blank lines; no paths left → exit 0; otherwise exit 0 if any
line does not match the pattern.

- [ ] **Step 4: Run the self-check, expect pass**

Run: `bash .github/scripts/touches-site.test.sh`
Expected: exit 0, no output.

- [ ] **Step 5: Wire it into `ci.yml`**

- `web` job: add a last step `bash .github/scripts/touches-site.test.sh`.
- `e2e` job: checkout with `fetch-depth: 2`; new first step after checkout, `id: scope`: on `pull_request`, pipe
  `git diff --no-renames --name-only HEAD^1 HEAD` (the PR merge commit against its base) into the script and write
  `site=true|false` to `$GITHUB_OUTPUT`; on any other event write `site=true`. When false, print
  `::notice::Documentation only: end-to-end scenarios skipped`.
- Every later `e2e` step gets `if: steps.scope.outputs.site == 'true'`.

- [ ] **Step 6: Commit, push, open the PR**

```bash
git add .github/scripts .github/workflows/ci.yml
git commit -m "ci: skip end-to-end scenarios when a pull request only changes documentation"
```
PR body: the off-site list, and that the required check still reports green when skipped.

- [ ] **Step 7: Verify on CI**

Expected on this PR: « End-to-end scenarios » runs the full suite (workflow files changed) and passes;
« Lint, types, tests » runs the self-check. After the owner merges, merge `main` into PR #164 (docs only): its
« End-to-end scenarios » ends green in under a minute with the notice.

### Task 2: Three machines, one required check

**Files:**
- Modify: `.github/workflows/ci.yml` (job `e2e`, new job `e2e-result`)

**Interfaces:**
- Consumes: step `scope` from Task 1.
- Produces: jobs `End-to-end scenarios on phone|tablet|desktop` and `End-to-end scenarios` (the required one).

- [ ] **Step 1: Make `e2e` a matrix**

`strategy: { fail-fast: false, matrix: { size: [phone, tablet, desktop] } }`, `name: End-to-end scenarios on ${{ matrix.size }}`,
last step `npm run e2e -- --retries=1 --project=${{ matrix.size }}` (the `setup-<size>` dependency runs with it).

- [ ] **Step 2: Add the job that carries the required name**

Job `e2e-result`, `name: End-to-end scenarios`, `needs: e2e`, `if: always()`, one step that fails unless
`needs.e2e.result == 'success'` (skipped scenarios are skipped steps, so their matrix jobs still succeed; a failed or
cancelled size makes the result non-success).

- [ ] **Step 3: Update the deploy job**

`deploy.needs`: replace `e2e` with `e2e-result`.

- [ ] **Step 4: Commit, push, open the PR**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: run end-to-end scenarios on three machines, one per screen size"
```

- [ ] **Step 5: Verify on CI**

Expected: three size jobs run in parallel, each with about 229 tests (setup included); « End-to-end scenarios »
green; total job time noted in the PR (target about 7 min against 19 min before).

### Task 3: Version line on « À propos »

**Files:**
- Create: `src/info/release.ts`
- Create: `src/info/release.test.ts`
- Modify: `src/info/AboutPage.tsx`, `src/i18n/fr-about.ts`, `e2e/about.spec.ts`

**Interfaces:**
- Produces: `releaseOf(tag: string | undefined): { number: string; url: string } | undefined` in
  `src/info/release.ts`; `fr.about.version` = `"Version"`; build variable `VITE_RELEASE_TAG` (read by Task 4).

- [ ] **Step 1: Write the failing tests**

```ts
expect(releaseOf("v1.1.0")).toEqual({
  number: "1.1.0",
  url: "https://github.com/Ventrilok/divercity/releases/tag/v1.1.0",
});
expect(releaseOf(undefined)).toBeUndefined();
expect(releaseOf("")).toBeUndefined();
```

- [ ] **Step 2: Run, expect failure**

Run: `npx vitest run src/info/release.test.ts` — Expected: FAIL, module not found.

- [ ] **Step 3: Implement `releaseOf`**

Strip one leading `v` for the number; URL from `SOURCE_CODE_URL` + `/releases/tag/` + the tag as given.

- [ ] **Step 4: Run, expect pass**

Run: `npx vitest run src/info/release.test.ts` — Expected: PASS.

- [ ] **Step 5: Show it on the page**

In `AboutPage.tsx`, module level: `const RELEASE = releaseOf(import.meta.env["VITE_RELEASE_TAG"])`, same pattern as
the Turnstile key. After the sections, inside `about-body`, when `RELEASE` is defined:
`<p className="about-version">{about.version} <a href={RELEASE.url}>{RELEASE.number}</a></p>`. Style in `about.css`
with existing tokens, small secondary text.

- [ ] **Step 6: End-to-end check of the default build**

In `e2e/about.spec.ts`, first test: `await expect(page.locator(".about-version")).toHaveCount(0)` (scenarios build
without a tag; a text match on « Version » could hit the prose).

- [ ] **Step 7: Run checks**

Run: `npm run check` then `npx playwright test e2e/about.spec.ts --project=desktop` — Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add src/info src/i18n/fr-about.ts e2e/about.spec.ts
git commit -m "feat: show the site version on the About page when built from a release"
```

### Task 4: Deploy on published release only

**Files:**
- Create: `.github/workflows/release.yml`
- Modify: `.github/workflows/ci.yml`, `README.md` (« Mise en ligne »), `docs/architecture.md` (deploy table row),
  `CLAUDE.md` (Sensitive points, Way of working)

**Interfaces:**
- Consumes: `VITE_RELEASE_TAG` from Task 3; jobs of `ci.yml` (reused whole).

- [ ] **Step 1: Make `ci.yml` pull-request-only and callable**

`on: { pull_request: {}, workflow_call: {} }`; remove the `push` trigger and the whole `deploy` job (it moves).

- [ ] **Step 2: Write `release.yml`**

- `on: release: types: [published]`; `permissions: contents: read`.
- Job `checks`: `uses: ./.github/workflows/ci.yml`.
- Job `deploy`, `name: Deploy to divercity.me`, `needs: checks`, `concurrency: deploy`, same env, secrets and
  variables as today's deploy job. Steps in this order:
  1. Guard: `gh api repos/${{ github.repository }}/releases/latest --jq .tag_name` must equal
     `${{ github.event.release.tag_name }}`, else fail with « A newer release is online: re-running an older one
     would roll the site back. » (`GH_TOKEN: ${{ github.token }}`).
  2. checkout, setup-node, setup-cli, `npm ci`.
  3. `npm run build` with today's three `VITE_*` values plus `VITE_RELEASE_TAG: ${{ github.event.release.tag_name }}`.
  4. `supabase link` then `supabase db push --remote --password "$SUPABASE_DB_PASSWORD" --yes`.
  5. « Send the site »: today's rsync step unchanged.
- Comment on the job: re-running a published release is safe (`db push` applies only missing migrations).

- [ ] **Step 3: Update the documentation**

- `README.md`, « Mise en ligne »: a merge on `main` no longer goes online; Claude prepares a draft release pinned to a
  commit with French notes (« Nouveautés », « Correctifs »); the owner reviews and publishes; publishing runs the
  checks, builds, pushes migrations, sends the site; a passing failure is re-run with « Re-run jobs »; numbering
  `vMAJEUR.MINEUR.CORRECTIF`.
- `docs/architecture.md`: « GitHub Actions compile et déploie à chaque publication de version ».
- `CLAUDE.md`, Sensitive points: « Publishing a GitHub release deploys the site and pushes migrations to the hosted
  database. A merge into `main` puts nothing online. » Way of working: « Claude prepares draft releases (pinned commit,
  French notes for divers) and never publishes one or pushes a tag. »

- [ ] **Step 4: Run checks**

Run: `npm run check` — Expected: pass (formatting of the Markdown files included).

- [ ] **Step 5: Commit, push, open the PR**

```bash
git add .github/workflows README.md docs/architecture.md CLAUDE.md
git commit -m "ci: deploy only when the owner publishes a release, no longer on every merge"
```
PR body: the release flow, the guard, and that this PR's own merge deploys nothing.

- [ ] **Step 6: Verify**

On the PR: the four checks run as before. After the owner merges: no workflow runs on `main`. The first real test is
the owner publishing `v1.0.0`; Claude then prepares that draft (pinned to the merge commit, notes « Première version
numérotée du site ») and reports the run's outcome after publication, including the version line on
https://divercity.me/a-propos.
