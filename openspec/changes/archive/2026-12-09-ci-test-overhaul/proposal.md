## Why

Rue's e2e suites (agent-written from openspec scenarios, never reviewed) dominate CI time (e2e is ~90 % of the run; Creative-Archive PR median 15.6 min, p90 47 min on the homelab runner) and many tests check CSS, geometry, animation timing or screenshots instead of behaviour. A red run on the runner cannot be told from a flake: no retries, no trace, `workers: 1`, fixed waits. The check is named `ci / ci / ci` in three places.

Creative-Archive is the pilot; the other four app repos follow as their own changes from this scope.

## What Changes

- **Diagnosis (S1).** In CI Playwright retries a failed test once and keeps its trace; a failed run uploads `playwright-report/` and `test-results/`. A test that passes on retry shows as flaky, not red. Local runs do not retry.
- **Throw-away tests go (S2).** `e2e/redesign-shots.test.ts`, `e2e/test-routes.test.ts`, the `src/routes/__mockups/*` unit tests (except the three production-guard checks Rue kept at Gate 1) and `scripts/version.test.ts` are deleted; `e2e/smoke.test.ts` is replaced by one `@smoke` journey. The `__mockups` routes stay.
- **One project per test (S3).** Default is `desktop`; `@phone` runs a test on the phone only, `@both` on both. A guard test fails a test that needs the phone project but has no tag. **BREAKING (suite):** ~328 tests stop running twice.
- **CSS and motion e2e cut (S4).** `type-scale`, `nav-fit`, `phone-bar`, `night-stage`, `overlay-motion`, `transitions`, `subtabs`, `a11y-floor` (sizes, overflow), `fingerprint` and `placeholders` (colour compare) give way to one overflow smoke on phone and desktop plus `@axe-core/playwright` on core pages. `check-slop`/`check-drift` keep guarding tokens; reduced-motion behaviour that changes what a user can do stays tested.
- **One server and database per worker (S5).** A worker-scoped fixture in `e2e/fixtures.ts` replaces the `webServer` block; port `PORT + workerIndex`, database `.e2e/<port>.db`; CI runs 3 workers, local 2.
- **No fixed waits (S6).** Every `waitForTimeout` and `networkidle` becomes an auto-waiting assertion, `expect.poll` or a response wait; `Date.now` timing leaves e2e.
- **Component tier (S7, S8).** A spike decides whether `vitest-browser-svelte` + `@vitest/browser-playwright` run as a second Vitest project (fallback: `svelte/server` for props-only components). Then tests move down a tier group by group: (a) component, (b) server load / form action / unit. An e2e file is deleted only after its replacement is green and coverage shows no loss.
- **Coverage evidence (S9).** `npm run coverage` (unit + component, `@vitest/coverage-v8`) and a measurement-only e2e client-coverage script; before/after per replaced file in `verification.md`. Not a CI gate.
- **Test tiers and nightly (S10).** `@smoke` marks critical journeys and the tarball runtime test, `@nightly` the long matrix tests. PR and push run everything except `@nightly`; a new `nightly.yml` (cron + `workflow_dispatch`, `homelab-check`, job `nightly-e2e`) runs everything.
- **Check names (S11).** Caller job `checks`, called job `build-and-test`: the check becomes `checks / build-and-test`. File names, the `release-tarball` artifact and `release.yml` stay; `docs/release.md` and the release spec name the new check.
- **Specs follow the tests (S12).** Per affected scenario the proof line moves to its new tier (`unit`, `component`, `e2e ("<name>")`) or to `manual`; scenarios that only checked CSS, geometry, animation duration or screenshots are removed with a reason. The repo's openspec config gains the `component` proof tier.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `harness`: e2e projects and per-worker isolation (S3, S5), failure diagnosis (S1), no fixed waits (S6), test tags and tiers (S2, S10), component tests (S7), lowest-tier rule (S8, S12), coverage evidence (S9); test-route scenarios move to unit (S2); the harness declaration describes the new suite.
- `release`: the check is `checks / build-and-test`, the gate skips `@nightly` and uploads the report on failure (S1, S10, S11); the nightly workflow (S10); the runbook's ruleset names the new check (S11); the one-off "Version 0.3.0" requirement goes with `scripts/version.test.ts` (S2).
- `design-system`: the redesign-shot and other `__mockups` fixture scenarios go (S2); the three `__mockups` guard scenarios stay; the layout and accessibility smoke replaces the CSS/token e2e (S4), and the cut scenarios are removed (written in wave 4).
- Written by the build units as each group moves (S8, S12), split per group so each can be reviewed: `tracking`, `images` (wave 3, tracking controls), `home`, `domain-lists`, `link-preview` (wave 3, form and state components), `autofill`, `artist-link`, `tags`, `settings` (wave 3, server tier), `layout`, `motion`, `domain-pages` and the rest of `design-system` (wave 4, with the S4 cut), `entries` (wave 4, from the wave-3 ledgers).

## Impact

- Test infrastructure: `playwright.config.ts`, `e2e/fixtures.ts` (new), `e2e/helpers.ts`, every `e2e/*.test.ts`, `vite.config.ts` (second Vitest project, coverage), new guard tests under `scripts/`, component tests next to components in `src/lib/**`.
- CI: `.github/workflows/ci.yml`, `gate.yml`, new `nightly.yml`; `release.yml` is not touched.
- Dependencies (dev only): `vitest-browser-svelte`, `@vitest/browser-playwright` (or none on fallback), `@vitest/coverage-v8`, `@axe-core/playwright`, a V8-to-istanbul converter if the coverage script needs one.
- Docs: `docs/release.md` (ruleset JSON, text), `AGENTS.md` (`## Harness` e2e paragraph), `README.md` (coverage commands), `openspec/config.yaml` (`component` proof tier).
- No app code, no tarball content change, no version bump, no tag (Gate 0 decision; Gate 2 can veto).

## Non-Goals

- The other four app repos, Homelab-Managment, Design-System, ci repo — each gets its own change after the pilot, from this scope.
- flow skill rules (planner/builder test guidance, naming in `repo-setup.md`, retries/trace defaults, test-tier rules) — a chore in `~/.agents` right after Gate 2 of the pilot, so it encodes what actually worked.
- GitHub rulesets (also for Life-Manager and Cooking-Hub, which require `ci / ci` today; Arcade has none) — one collected follow-up with Rue's approval per repo. No `gh api` write calls in this change.
- Splitting `build-and-test` into separate static/unit/e2e jobs — gain is 1–3 min, not worth the artifact hand-off (`package.test.ts` reads `build/`).
- Visual regression (`toHaveScreenshot`), mutation testing — not asked, no baseline exists.
- Changing app code, upgrading Svelte/Vite/Vitest, removing server unit tests (`src/lib/server/*`), removing `test`-flag routes from production code.
- npm cache (deliberately off for release integrity), Playwright browser caching.
- Editing the archived spec copies under `openspec/changes/archive/` (they keep `ci / ci`).
- A version bump or release tag for this change: the tarball does not change, and a bump would redeploy the same app through Homelab.

## Appetite

1–2 weeks, several sessions, four build waves.

## Done criteria

- [ ] A red CI run in this repo has a downloadable trace artifact; `retries: 1` is in effect in CI.
- [ ] Creative-Archive PR runs show the check `checks / build-and-test`, and the e2e step median on the homelab runner is ≤ 400 s over 5 PRs after merge (today 821 s; p90 of the whole run ≤ 20 min, today 47).
- [ ] `rg 'waitForTimeout|networkidle' e2e` has no hits; e2e files with `redesign-shots`, `test-routes`, `smoke` as listed are gone.
- [ ] Every e2e test is tagged or defaults to one project; a guard test fails on an untagged test that runs in both.
- [ ] `npm run coverage` and the e2e-coverage script exist; `verification.md` shows before/after for every replaced file.
- [ ] `nightly.yml` ran green once via `workflow_dispatch`.
- [ ] `openspec validate --strict` is clean and Verify reports 0 scenario gaps.
- [ ] `docs/release.md` and the release spec name the new check; a push to main with a tag still publishes (checked by `release.yml` logic via the unchanged `ci.yml` run lookup, not by a real release).
