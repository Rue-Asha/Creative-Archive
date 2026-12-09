# Scope: ci-test-overhaul

Triage: feature — pilot in Creative-Archive of a CI/test-suite overhaul meant for all five app repos. Appetite: 1–2 weeks, several sessions, four waves.

## Problem
Rue's e2e suites (agent-written from openspec scenarios, never reviewed) dominate CI time (e2e is ~90 % of the run; Creative-Archive PR median 15.6 min, p90 47 min on the homelab runner) and many tests check CSS, geometry, animation timing or screenshots instead of behaviour. A red run on the runner cannot be told from a flake: no retries, no trace, `workers: 1`, fixed waits. The check is named `ci / ci / ci` in three places.

## Flows
- Open PR: push → `ci` workflow → `checks / build-and-test` + `security-baseline / *` → merge. Must stay green-or-red for real reasons and be faster.
- Push to main: same workflow on ubuntu-24.04 → uploads `release-tarball` → `release.yml` finds the run by workflow file `ci.yml` → publishes. Must keep working unchanged.
- Nightly: cron → long matrix tests on the homelab runner → result visible in the Actions tab.
- Local: `npm run proof` / `proof:full` keep working with the new fixture.

## In scope
- **S1** Diagnosis: in CI the Playwright config sets `retries: 1`, `trace: 'retain-on-failure'`, and a failed run uploads `playwright-report/` and `test-results/` as an artifact; a test that passes on retry shows as flaky in the report.
  - edges: local runs have no retries · green run uploads nothing · a retry that passes is not a red check.
- **S2** Throw-away tests are deleted: `e2e/redesign-shots.test.ts`, `e2e/test-routes.test.ts` (duplicates `src/routes/__test/test-routes.test.ts`), the `src/routes/__mockups/*` unit tests, `scripts/version.test.ts`; `e2e/smoke.test.ts` is replaced by one `@smoke` journey.
  - edges: nothing else imports them · `__mockups` routes themselves stay (they are not tests) · the deleted tests' scenarios are handled in S12.
- **S3** Each e2e test runs in one project. Default is `desktop`; `phone` only for tests that need touch or the phone layout, chosen per test (title tag `@phone`, or both with `@both`). Tests that branch on `posture()` inside stay in both.
  - edges: ~328 tests run in both projects today, 20 are phone-only, 32 desktop-only · the harness scenario "Each e2e test runs on phone and desktop" changes via S12 · a test with no tag must fail a guard test, not silently run twice.
- **S4** Layout, CSS, token and animation e2e tests are cut to one overflow smoke on phone and desktop plus `@axe-core/playwright` on 3–4 core pages: `type-scale`, `nav-fit`, `phone-bar`, `night-stage`, `overlay-motion`, `transitions`, `subtabs`, `a11y-floor` (sizes, overflow), `fingerprint`, `placeholders` (colour compare).
  - edges: `check-drift` / `check-slop` keep guarding tokens in `proof` · reduced-motion behaviour that changes what the user can do (not durations) stays tested.
- **S5** One server and one database per Playwright worker: a worker-scoped fixture in `e2e/fixtures.ts` starts `node build` from `E2E_APP_DIR` on `PORT + workerIndex` with `DATABASE_PATH=.e2e/<port>.db`; the `webServer` block is gone; all e2e files import `test` from `./fixtures`; CI runs `workers: 3`.
  - edges: crash → Playwright's new `workerIndex` gives a new port · stale `.e2e/*.db` deleted by the fixture · the six files without `reset()` (smoke, nav-fit, icons, redesign-shots, phone-bar, brands-shops) are checked for DB independence · `proof:full` locally uses the same fixture (default workers = 2) · readiness is polled by the fixture · port base still comes from `PORT`.
- **S6** Every `waitForTimeout` and `networkidle` in `e2e/` is replaced by an auto-waiting assertion, `expect.poll` or a response wait (known: `helpers.ts:57`, `status`, `shelves`, `rating`, `collection-select`, `collection-reorder`, `cards`, `a11y-floor`, `resources`, `entry-edit`).
  - edges: tests that prove "nothing happens" use `expect.poll` with an explicit window · `Date.now`-based timing (`transitions`, `shelves`) is removed or moved to unit.
- **S7** spike: can `vitest-browser-svelte` + `@vitest/browser-playwright` run as a second Vitest project with Vitest 5 / Vite 8 / Svelte 5.57? → answer unblocks S8 (component tier). If not, fall back to server rendering (`svelte/server`) for props-only components and S8 shrinks to group (b).
- **S8** Tests move down a tier, one group at a time. (a) Component: `rating`, `progress`, `status`, `cards`, `form-controls`, `icons`, `placeholders`, `handles`, the `*-states` files (`add`, `edit`, `entry`, `list`, `home`, `domain`), parts of `dialogs`. (b) Server load / form action / unit: `autofill`, `autofill-errors`, `artist-autofill`, `entry-form`, `entry-edit`, `delete`, `tags`, parts of `settings`. An e2e file is deleted only after its replacement is green and S9 shows no coverage loss.
  - edges: components that import `$app/*` get mocks · Svelte transitions in component tests · `proof` runs the component project (kept under ~1 min) · ~25 files stay e2e (`journey`, `nav`, `unsaved`, `collection-reorder`, `list-select`, runtime/tarball, …).
- **S9** Coverage evidence: `@vitest/coverage-v8` for unit+component (`npm run coverage`); a measurement-only script collects client coverage from the e2e run (Playwright JS coverage, Chromium). `verification.md` shows before/after per replaced file. Not a CI gate.
  - edges: needs sourcemaps in a measurement build only, not the release build · server-load code is not covered by client coverage; those replacements (S8b) are judged by scenario mapping instead.
- **S10** Test tiers: critical journeys and the tarball runtime test are tagged `@smoke`; long matrix tests (full `a11y-floor`, responsive widths × screens) are tagged `@nightly`. PR and push-to-main run everything except `@nightly`. A new workflow `nightly.yml` (cron + `workflow_dispatch`, runner `homelab-check`, job `nightly-e2e`) runs everything including `@nightly`.
  - edges: the push run still builds, tests and uploads `release-tarball`, so release is unchanged · a red nightly does not open a PR (visible in the Actions tab) · a test tagged both `@smoke` and `@nightly` is a guard-test failure.
- **S11** Check names: workflow stays `ci` (`ci.yml`), the caller job is `checks`, the called job in `gate.yml` is `build-and-test`; the check context becomes `checks / build-and-test` (shown as `ci / checks / build-and-test`). `security-baseline / *` unchanged. File names `ci.yml`, `gate.yml`, `release.yml` and artifact `release-tarball` stay, so `release.yml` is not touched. Updated: `docs/release.md` (ruleset JSON, text), `openspec/specs/release/spec.md:24,80`, `scripts/workflows.test.ts` (expects `nightly.yml` too).
  - edges: no ruleset exists in this repo, so nothing breaks on GitHub · the archived spec copy is left alone · `concurrency` group `ci-…` keeps its name.
- **S12** Specs follow the tests (delta specs): per affected scenario the proof line moves to its new tier (`unit`, `component`, `e2e ("<name>")` for merged tests) or to `manual`; scenarios that only checked CSS, geometry, animation duration or screenshots are removed with a reason. Verify reports 0 gaps.
  - edges: the harness scenario about running on both projects is rewritten for S3 · 58 of 61 e2e files carry `Scenario:` titles, renamed or merged tests keep the scenario title or use the `e2e ("<name>")` form · the planner splits the delta by group so it can be reviewed.

## Non-goals
- The other four app repos, Homelab-Managment, Design-System, ci repo — each gets its own change after the pilot, from this scope.
- flow skill rules (planner/builder test guidance, naming in `repo-setup.md`, retries/trace defaults, test-tier rules) — a chore in `~/.agents` right after Gate 2 of the pilot, so it encodes what actually worked.
- GitHub rulesets (also for Life-Manager and Cooking-Hub, which require `ci / ci` today; Arcade has none) — one collected follow-up with Rue's approval per repo.
- Splitting `build-and-test` into separate static/unit/e2e jobs — gain is 1–3 min, not worth the artifact hand-off (`package.test.ts` reads `build/`).
- Visual regression (`toHaveScreenshot`), mutation testing — not asked, no baseline exists.
- Changing app code, upgrading Svelte/Vite/Vitest, removing server unit tests (`src/lib/server/*`), removing `test`-flag routes from production code.
- npm cache (deliberately off for release integrity), Playwright browser caching.

## Codebase touchpoints
- `playwright.config.ts` — retries/trace/workers, projects, remove `webServer` (explorer: per-worker feasibility)
- `e2e/fixtures.ts` (new), `e2e/helpers.ts`, all `e2e/*.test.ts` — import swap, project tags, waits (explorer: per-worker feasibility)
- `.github/workflows/ci.yml`, `gate.yml` — job names, grep-invert nightly, artifact on failure; `nightly.yml` new (explorer: job names)
- `docs/release.md:68-109`, `openspec/specs/release/spec.md:24,80`, `scripts/workflows.test.ts:9`, `scripts/proof-guards.test.ts` (explorer: spec-to-test, job names)
- `openspec/specs/harness/spec.md` (ports/DB, both-projects scenario) and every spec with `- **proof:** e2e` for moved/removed tests (explorer: spec-to-test)
- `vite.config.ts` (second Vitest project, coverage), `package.json` (new devDependencies), `src/lib/{ui,components,entries,shell,select}` components (explorer: component tests)
- `release.yml:41` finds the run via `--workflow ci.yml` and the artifact `release-tarball` — must not change.

## Risks
- R1 Vitest-browser packages untested against Vitest 5 / Vite 8 / Svelte 5.57 → spike S7 in wave 3, fallback defined.
- R2 3 workers × (server + SQLite + sharp) may overload `homelab-check` → measured in wave 2; fallback `workers: 2`; retries from S1 are already on.
- R3 Parallelism exposes hidden test coupling (the six files without `reset()`, order dependence) → S5 edge check; `retries` and trace from wave 1 diagnose.
- R4 The delta spec touches hundreds of scenarios → accepted; planner splits it per group.
- R5 Client-only coverage misses server-load replacements → accepted; S8b judged by scenario mapping.
- R6 Release: the tarball does not change, so a version bump would deploy identical code → accepted, see Decisions.
- R7 `nightly.yml` is another workflow on the self-hosted runner → accepted; read-only token (`permissions: contents: read`), pinned actions like the others, same security-baseline lint applies.

## Decisions
- Scope 1–7 of the audit, rolled out with Creative-Archive as pilot, then the other repos as separate small changes — WIP limit of 2; Rue's call.
- Check names `checks / build-and-test` — Rue picked this over three separate jobs; keeps one job and no artifact hand-off.
- Specs follow the tests (delta), scenarios for CSS/geometry/motion/screenshots are removed rather than re-tested — Rue's call; otherwise only throw-away tests could go.
- Tiering: `@smoke` marks critical tests, `@nightly` marks the long matrix; PR and push run everything except `@nightly` for now. Rue asked for "@smoke on PR, rest nightly"; narrowing PR to `@smoke` only becomes safe once S8 carries the logic, so the tag exists and the grep can be tightened later (one line in `gate.yml`).
- Rulesets are a collected follow-up; no `gh api` write calls in this change.
- No version bump and no tag for this change (`release: tag` in the repo's Harness is overridden for this change): no app code or tarball content changes, and a bump would redeploy the same app through Homelab. Gate 2 can veto this.
- The flow-skill update runs as its own chore after Gate 2 of this change.

## Done when
- A red CI run in this repo has a downloadable trace artifact; `retries: 1` is in effect in CI.
- Creative-Archive PR runs show the check `checks / build-and-test`, and the e2e step median on the homelab runner is ≤ 400 s over 5 PRs after merge (today 821 s; p90 of the whole run ≤ 20 min, today 47).
- `rg 'waitForTimeout|networkidle' e2e` has no hits; e2e files with `redesign-shots`, `test-routes`, `smoke` as listed are gone.
- Every e2e test is tagged or defaults to one project; a guard test fails on an untagged test that runs in both.
- `npm run coverage` and the e2e-coverage script exist; `verification.md` shows before/after for every replaced file.
- `nightly.yml` ran green once via `workflow_dispatch`.
- `openspec validate --strict` is clean and Verify reports 0 scenario gaps.
- `docs/release.md` and the release spec name the new check; a push to main with a tag still publishes (checked by `release.yml` logic via the unchanged `ci.yml` run lookup, not by a real release).

## Split off
- Rollout to Life-Manager, Notes-Archive, Rues-Arcade, Rues-Cooking-Hub (each its own change from this scope; Notes-Archive after `desktop-polish`, Cooking-Hub after its uncommitted work is dealt with; Life-Manager adds its `setClock` isolation and Cooking-Hub / Life-Manager need a ruleset update for the new check name).
- flow-skill rules chore in `~/.agents` (after this Gate 2).
- Rulesets for all repos (after the pilot).
- Splitting `build-and-test` into separate jobs.
