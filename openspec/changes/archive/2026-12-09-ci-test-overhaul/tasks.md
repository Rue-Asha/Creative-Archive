<!--
Waves (max 3 builders each): W1: 1 ∥ 2 ∥ 3 · W2: 4 ∥ 5 ∥ 6 · W3: 7 ∥ 8 ∥ 9 · W4: 10 ∥ 11 · Ship: 12 (orchestrator, after the merge).
Order differs from the Gate 0 shape for file ownership (design.md → P1): the S7 spike runs in wave 1, S6 runs with S5 in wave 2.
Ports: wave 1 uses flow-unit's port. From wave 2 on every e2e run uses PORT = 4700 + 10·n (U4 4740, U5 4750, U6 4760,
U7 4770, U8 4780, U9 4790, U10 4800, U11 4810), because a run takes PORT … PORT + workers − 1 (design.md → P10).
Every local proof:full runs under `flock /home/Rue/.cache/flow/proof-full.lock`. Run `npm run build` once in a fresh worktree.
Delta files: only the unit that names a `specs/<cap>/spec.md` in its files edits it; a scenario in another capability goes
into the unit's ledger (design.md → Contracts → Ledger). After any delta edit: `openspec validate ci-test-overhaul --strict`.
A renamed or merged test keeps its "Scenario: <title>", or the scenarios it proves name it as `e2e ("<name>")`.
Proof lines name tests without their tags. Never get a test green by loosening it; a removed scenario needs a reason in the ledger.
Component test files are one per component, owned by the unit whose e2e file is about that component; another unit
that needs the same component writes `<Component>.<topic>.component.test.ts`.
No app code changes (non-goal): if a move needs one, stop and report it. No version bump, no tag, no `gh api` writes.
-->

## 1. CI check names and failure artifact

> unit: depends=none · scope=S1,S11 · files=.github/workflows/ci.yml, .github/workflows/gate.yml, docs/release.md, scripts/workflows.test.ts

- [x] 1.1 Write "Scenario: The check is named checks / build-and-test", "Scenario: Release still finds the push run", "Scenario: A failed run uploads the report and traces", "Scenario: A green run uploads no report" and "Scenario: Runbook names the new check" in `scripts/workflows.test.ts` (leave the pinned-actions test's file list at ci/gate/release; unit 6 adds `nightly.yml`); watch them fail
- [x] 1.2 `ci.yml`: caller job `ci` → `checks`; `gate.yml`: job id and name `build-and-test`. Workflow name `ci`, file names, concurrency group `ci-…` and artifact `release-tarball` stay; `release.yml` is not touched
- [x] 1.3 `gate.yml`: the e2e step runs `npm run test:e2e -- --reporter=list,html` (design.md → P6); after it an `actions/upload-artifact` step with the existing pin, `if: failure()`, uploading `playwright-report/` and `test-results/` (`if-no-files-found: ignore`)
- [x] 1.4 `docs/release.md`: ruleset JSON context and text → `checks / build-and-test`, no `ci / ci` left (documentation only, no `gh api` call); `npm run proof` green

## 2. E2E routing, throw-away tests and smoke tags

> unit: depends=none · scope=S1,S2,S3,S10 · files=playwright.config.ts, e2e/*.test.ts (title tags and project skips only), e2e/harness.test.ts, e2e/redesign-shots.test.ts, e2e/test-routes.test.ts, e2e/smoke.test.ts, src/routes/__mockups/mockups-guard.test.ts, src/routes/__mockups/redesign/credits.test.ts, src/routes/__mockups/redesign/redesign-guard.test.ts, src/routes/__mockups/redesign/wire/list/parts/wire-screens.test.ts, scripts/version.test.ts, src/routes/__test/test-routes.test.ts, scripts/e2e-config.test.ts, scripts/e2e-tags.test.ts, docs/functional-contract.md

- [x] 2.1 Write "Scenario: CI retries a failing e2e test once", "Scenario: Local e2e runs do not retry" and "Scenario: A test that passes on retry is flaky, not red" (`scripts/e2e-config.test.ts`; the flaky one runs Playwright on a throwaway config and test in a temp dir that fails while `testInfo.retry === 0`, with the repo config's CI retries, and reads the JSON report), then set `retries` (1 in CI, 0 locally) and `trace: 'retain-on-failure'` in `playwright.config.ts`
- [x] 2.2 Write "Scenario: Untagged tests run on desktop only", "Scenario: Phone tests run on the phone only", "Scenario: Tests tagged both run in both projects", "Scenario: A phone-dependent test without a tag fails the guard" and "Scenario: A test tagged phone and both fails the guard" (`scripts/e2e-tags.test.ts`, design.md → P8); then the project `grep`/`grepInvert` (P4)
- [x] 2.3 Tag the suite: a phone-only project skip becomes `@phone`, a desktop-only skip is dropped, a test that branches on `posture()`/`isMobile`/`hasTouch`/the project name gets `@both` (or one tag if only one branch proves its scenario); a test that sets its own viewport stays untagged. Report the [phone]/[desktop] test counts before and after
- [x] 2.4 Delete `e2e/redesign-shots.test.ts`, `e2e/test-routes.test.ts`, `e2e/smoke.test.ts`, `src/routes/__mockups/redesign/wire/list/parts/wire-screens.test.ts` and `scripts/version.test.ts` (the `__mockups` routes stay); keep `src/routes/__mockups/mockups-guard.test.ts`, and in `redesign-guard.test.ts` and `credits.test.ts` keep only the guard cases "Redesign mockups are hidden without the test flag" and "Mockup photos stay out of the product" (delete the other cases: the world-photo and mockData checks, "Every mockup photo is credited", "Every world has a mood photo"; the files stay, trimmed), as Rue decided at Gate 1; move "Scenario: App is hydrated before tests interact" into a new `e2e/harness.test.ts`; rename and tighten the reset and seed tests in `src/routes/__test/test-routes.test.ts` to "Scenario: Reset empties the archive" and "Scenario: Seed returns the ids of what it inserted" per their THEN clauses; drop the stale `test-routes.test.ts` mention in `docs/functional-contract.md`; write "Scenario: Throw-away tests are gone" (`scripts/e2e-config.test.ts`)
- [x] 2.5 Tag `@smoke` on every test in `e2e/journey.test.ts` ("Done: add Blonde, Frank Ocean linked, Listened, rated 4.5" replaces `smoke.test.ts`) and on "Scenario: Upload an image in the form" in `e2e/entry-image.test.ts`; write "Scenario: Critical journeys are tagged smoke" (`scripts/e2e-tags.test.ts`)
- [x] 2.6 `PORT=<flow-unit port> npm run proof:full` green under the flock

## 3. Spike: component test project (S7)

> unit: depends=none · scope=S7 · files=vite.config.ts, package.json, package-lock.json, .gitignore, src/lib/testing/component.ts, src/lib/testing/Probe.svelte, src/lib/testing/probe.component.test.ts, openspec/changes/ci-test-overhaul/design.md, openspec/changes/ci-test-overhaul/specs/harness/spec.md

- [x] 3.1 Spike: add `vitest-browser-svelte` and `@vitest/browser-playwright` at versions that declare Vitest 5 support, and a `component` project in `vite.config.ts` (`src/**/*.component.test.ts`, Chromium) next to a `unit` project that keeps today's includes minus that pattern; record the answer in design.md → "S7 spike result" (versions, config, run time)
- [x] 3.2 Write "Scenario: Component tests run in Chromium in proof", "Scenario: A component that imports app modules renders with mocks" and "Scenario: A Svelte transition completes in a component test" in `src/lib/testing/probe.component.test.ts` against a test-only `Probe.svelte` (a button, a `$app/navigation` call, a `transition:` block, no styles); then `src/lib/testing/component.ts` with the render helper and the `$app/*` mocks (design.md → Contracts)
- [x] 3.3 Only if 3.1 fails: the fallback of design.md → P12 (node project with `svelte/server`, harness delta's "Component tests" rewritten, the group (a) files that stay e2e listed in the S7 result); `openspec validate ci-test-overhaul --strict`
- [x] 3.4 `npm run proof` green; report the component project's duration from the output

## 4. One server per worker, no fixed waits

> unit: depends=2 · scope=S5,S6 · files=playwright.config.ts, e2e/fixtures.ts, e2e/helpers.ts, e2e/*.test.ts (imports and waits), e2e/harness.test.ts, scripts/e2e-server.ts, scripts/e2e-server.test.ts, scripts/e2e-config.test.ts, AGENTS.md, openspec/changes/ci-test-overhaul/ledger/U4.md

- [x] 4.1 Write "Scenario: No fixed waits in e2e" and "Scenario: No wall-clock timing in e2e" (`scripts/e2e-config.test.ts`); replace every `waitForTimeout`/`networkidle` (`helpers.ts:57` `countSaves`, `status`, `shelves`, `resources`, `rating`, `collection-select`, `collection-reorder`, `cards`, `a11y-floor`) and the `Date.now` timing (`transitions`, `shelves`) with auto-waiting assertions, `expect.poll` or response waits; a "nothing happens" check polls over an explicit window. Run the touched files with `--repeat-each=5`. A scenario that can no longer be checked without timing goes into `ledger/U4.md`
- [x] 4.2 Write "Scenario: A replacement worker starts on its own port", "Scenario: A stale worker database is removed" and "Scenario: Tests wait until the worker's server answers" (`scripts/e2e-server.test.ts`); then `scripts/e2e-server.ts` (design.md → P7)
- [x] 4.3 Write "Scenario: CI runs three workers, local runs two", "Scenario: Every e2e file uses the worker fixture" (`scripts/e2e-config.test.ts`) and "Scenario: Each worker gets its own server and database" (`e2e/harness.test.ts`); then `e2e/fixtures.ts` per design.md → Contracts → Worker fixture (including the `E2E_COVERAGE` hook), remove `webServer`, `workers` 3 in CI and 2 locally, swap every e2e file's `test` import to `./fixtures`
- [x] 4.4 Parallel check: the no-reset files (`icons`, `nav-fit`, `phone-bar`, `brands-shops`) and then the whole suite with `--workers=3 --repeat-each=3` green; fix coupling in the tests, not the app. Measure the e2e wall time at workers 1, 2 and 3 locally. Both go into the report (evidence for "Tests without a reset are safe side by side", design.md → P11)
- [x] 4.5 `AGENTS.md` `## Harness` e2e paragraph: tags and default project, per-worker fixture and ports, worker counts, CI retries and traces, no fixed waits; `PORT=4740 npm run proof:full` green

## 5. Coverage tooling

> unit: depends=3 · scope=S9 · files=vite.config.ts, package.json, package-lock.json, .gitignore, README.md, scripts/e2e-coverage.mjs, scripts/coverage-diff.mjs, scripts/coverage.test.ts

- [x] 5.1 Write "Scenario: The release build carries no sourcemaps" and "Scenario: Coverage is not a CI gate" (`scripts/coverage.test.ts`)
- [x] 5.2 `npm run coverage`: `@vitest/coverage-v8` over the `unit` and `component` projects, `src/**/*.{ts,svelte}`, writing `coverage/coverage-final.json` and HTML; run it once and report its duration
- [x] 5.3 Write "Scenario: Raw Chromium coverage maps to source files" and "Scenario: Coverage diff names lines lost by a replacement" (fixtures generated inside the test); then `scripts/e2e-coverage.mjs` (`npm run coverage:e2e -- <e2e files>`: sourcemapped measurement build outside `build/`, `E2E_APP_DIR` pointing at it, `E2E_COVERAGE` dir, mapped to `src/` files) and `scripts/coverage-diff.mjs`, per design.md → Contracts → Coverage commands
- [x] 5.4 Check the converter on one real recording: a throwaway script (not committed) starts the measurement build, records `page.coverage` for `/` with Playwright's library API and feeds it through the converter; the full `coverage:e2e` run needs unit 4's fixture and first runs in wave 3
- [x] 5.5 `README.md`: the two coverage commands and that neither runs in CI; `.gitignore`: `coverage/`, `coverage-e2e/`, the measurement build dir; `npm run proof` green

## 6. Test tiers and the nightly workflow

> unit: depends=1,2 · scope=S10 · files=.github/workflows/gate.yml, .github/workflows/nightly.yml, scripts/workflows.test.ts, scripts/e2e-tags.test.ts

- [x] 6.1 Write "Scenario: PR and push runs skip nightly tests", "Scenario: Nightly runs every e2e test" and "Scenario: A red nightly opens nothing", and extend "Scenario: Workflow actions are pinned to commit SHAs" to expect `nightly.yml` (`scripts/workflows.test.ts`)
- [x] 6.2 `gate.yml`: the e2e step adds `--grep-invert @nightly`. `nightly.yml`: `schedule` (one nightly cron) and `workflow_dispatch`, `permissions: contents: read`, job `nightly-e2e` on `["self-hosted","homelab-check"]`, checkout with `persist-credentials: false`, setup-node 22 without cache (pins copied from `gate.yml`), `npm ci`, `npx playwright install chromium`, `npm run build`, `npm run test:e2e`
- [x] 6.3 Write "Scenario: A test tagged smoke and nightly fails the guard" (`scripts/e2e-tags.test.ts`, inline sample plus the pass over `e2e/`); `npm run proof` green

## 7. Tracking controls move to component tests

> unit: depends=3,4,5 · scope=S8,S9,S12 · files=e2e/rating.test.ts, e2e/progress.test.ts, e2e/status.test.ts, e2e/cards.test.ts, e2e/placeholders.test.ts, src/lib/**/*.component.test.ts (rating, progress, status, card and placeholder components), openspec/changes/ci-test-overhaul/specs/tracking/spec.md, openspec/changes/ci-test-overhaul/specs/images/spec.md, openspec/changes/ci-test-overhaul/ledger/U7.md

- [x] 7.1 Baseline: `npm run coverage:e2e -- <file>` for each of the five files, JSON kept outside the repo; list every test with its scenario and decide: component test, stays e2e (needs pages or navigation; the file stays, trimmed), or removed (CSS, geometry, colour, duration or screenshot only)
- [x] 7.2 Write the component tests, each named "Scenario: <title>" from its scenario's THEN clauses (design.md → Contracts → Component tests), green in `npm run proof`
- [x] 7.3 Per file: `npm run coverage` for its replacements, `node scripts/coverage-diff.mjs` against the baseline; no lost line, or each one justified in `ledger/U7.md` → Coverage; only then delete the e2e file (or trim it to its e2e-only tests)
- [x] 7.4 Deltas `specs/tracking/spec.md` and `specs/images/spec.md` (design.md → Contracts → Group deltas); `motion` and `entries` rows into `ledger/U7.md`; `openspec validate ci-test-overhaul --strict`; `PORT=4770 npm run proof:full` green

## 8. Form and state components move to component tests

> unit: depends=3,4,5 · scope=S8,S9,S12 · files=e2e/form-controls.test.ts, e2e/icons.test.ts, e2e/handles.test.ts, e2e/dialogs.test.ts, e2e/add-states.test.ts, e2e/edit-states.test.ts, e2e/entry-states.test.ts, e2e/list-states.test.ts, e2e/home-states.test.ts, e2e/domain-states.test.ts, src/lib/**/*.component.test.ts and src/routes/**/*.component.test.ts (those components and pages), openspec/changes/ci-test-overhaul/specs/home/spec.md, openspec/changes/ci-test-overhaul/specs/domain-lists/spec.md, openspec/changes/ci-test-overhaul/specs/link-preview/spec.md, openspec/changes/ci-test-overhaul/ledger/U8.md

- [x] 8.1 Baseline: `npm run coverage:e2e -- <file>` for each of the ten files; list every test with its scenario and decide: component test, stays e2e (cross-page `dialogs` parts, anything needing navigation; the file stays, trimmed), or removed (CSS, geometry, colour, duration or screenshot only). `icons` checks served files and head links: a unit test on the static files and `app.html` is fine
- [x] 8.2 Write the component (or unit) tests, each named "Scenario: <title>" from its scenario's THEN clauses, green in `npm run proof`
- [x] 8.3 Per file: coverage diff against the baseline; no lost line, or each one justified in `ledger/U8.md` → Coverage; only then delete or trim the e2e file
- [x] 8.4 Deltas `specs/home/spec.md`, `specs/domain-lists/spec.md`, `specs/link-preview/spec.md`; `design-system`, `entries`, `layout` and `domain-pages` rows into `ledger/U8.md`; `openspec validate ci-test-overhaul --strict`; `PORT=4780 npm run proof:full` green

## 9. Server load, form action and unit tier

> unit: depends=3,4,5 · scope=S8,S9,S12 · files=e2e/autofill.test.ts, e2e/autofill-errors.test.ts, e2e/artist-autofill.test.ts, e2e/entry-form.test.ts, e2e/entry-edit.test.ts, e2e/delete.test.ts, e2e/tags.test.ts, e2e/settings.test.ts, new test files next to the loads, actions and providers they cover (src/routes/**/*.test.ts, src/lib/**/*.test.ts, src/lib/**/*.component.test.ts; existing test files are not edited), openspec/changes/ci-test-overhaul/specs/autofill/spec.md, openspec/changes/ci-test-overhaul/specs/artist-link/spec.md, openspec/changes/ci-test-overhaul/specs/tags/spec.md, openspec/changes/ci-test-overhaul/specs/settings/spec.md, openspec/changes/ci-test-overhaul/ledger/U9.md

- [x] 9.1 List every test of the eight files with its scenario and decide: unit test on the load, action or provider (with the test database and fakes as `src/lib/server/*.test.ts` do), component test for client-only behaviour (debounce, prefill), stays e2e (upload flows in `settings`, anything needing navigation; the file stays, trimmed), or removed (CSS, geometry, colour, duration or screenshot only)
- [x] 9.2 Write the tests, each named "Scenario: <title>" from its scenario's THEN clauses, green in `npm run proof`
- [x] 9.3 Per file: the scenario mapping into `ledger/U9.md` → Coverage (client coverage cannot see server code, design.md → R5); for client-side replacements also the coverage diff; only then delete or trim the e2e file
- [x] 9.4 Deltas `specs/autofill/spec.md`, `specs/artist-link/spec.md`, `specs/tags/spec.md`, `specs/settings/spec.md`; `entries` and `motion` rows into `ledger/U9.md`; `openspec validate ci-test-overhaul --strict`; `PORT=4790 npm run proof:full` green

## 10. Cut CSS and motion e2e, layout smoke, nightly matrix

> unit: depends=4,7,8,9 · scope=S4,S10,S12 · files=e2e/type-scale.test.ts, e2e/nav-fit.test.ts, e2e/phone-bar.test.ts, e2e/night-stage.test.ts, e2e/overlay-motion.test.ts, e2e/transitions.test.ts, e2e/subtabs.test.ts, e2e/a11y-floor.test.ts, e2e/fingerprint.test.ts, e2e/nav.test.ts, e2e/layout-smoke.test.ts, package.json, package-lock.json, scripts/e2e-tags.test.ts, openspec/changes/ci-test-overhaul/specs/design-system/spec.md, openspec/changes/ci-test-overhaul/specs/layout/spec.md, openspec/changes/ci-test-overhaul/specs/motion/spec.md, openspec/changes/ci-test-overhaul/specs/domain-pages/spec.md, openspec/changes/ci-test-overhaul/ledger/U10.md

- [x] 10.1 Write "Scenario: Core pages do not scroll sideways" (`@both`) and "Scenario: Core pages have no serious accessibility violations" in `e2e/layout-smoke.test.ts` with `@axe-core/playwright` (exclusions per design.md → P9, each listed in the report)
- [x] 10.2 Go through the nine files test by test: keep behaviour (what a user can do, see or reach — e.g. the phone bar hiding on field focus, the current pill, back restoring the shelf scroll, no view transition, reduced motion that changes what the user can do), remove CSS values, token values, geometry for its own sake, durations and screenshots; trim the files, delete the ones left empty
- [x] 10.3 Tag `@nightly` on the a11y-floor width matrix ("No horizontal page scroll from 320 to 1920") and on any other test that loops over four or more viewport sizes (e.g. "One Main navigation at every width"); write "Scenario: Long matrix tests are tagged nightly" (`scripts/e2e-tags.test.ts`)
- [x] 10.4 Deltas `specs/design-system/spec.md` (extend the planning delta), `specs/layout/spec.md`, `specs/motion/spec.md`, `specs/domain-pages/spec.md`, including the rows for these capabilities from `ledger/U4.md`, `ledger/U7.md`, `ledger/U8.md` and `ledger/U9.md`; this unit's own removals with reasons in `ledger/U10.md`; `openspec validate ci-test-overhaul --strict`; `PORT=4800 npm run proof:full` green

## 11. Remaining spec delta and coverage report

> unit: depends=7,8,9 · scope=S9,S12 · files=openspec/changes/ci-test-overhaul/specs/entries/spec.md, openspec/changes/ci-test-overhaul/coverage.md, AGENTS.md

- [x] 11.1 Delta `specs/entries/spec.md` from the `entries` rows of `ledger/U4.md`, `U7.md`, `U8.md` and `U9.md`; check every named test exists with that name; `openspec validate ci-test-overhaul --strict`
- [x] 11.2 `coverage.md`: one row per replaced e2e file from the ledgers' Coverage sections (e2e lines covered, lines lost, verdict; server-tier files with their scenario mapping), the table Verify copies into `verification.md`
- [x] 11.3 `AGENTS.md` `## Harness`: the `@smoke`/`@nightly` tiers (local `proof:full` runs all, the gate skips `@nightly`, `nightly.yml` runs all), the `component` project and the coverage commands; `npm run proof` green

## 12. After the merge (orchestrator, in Ship)

> unit: depends=10,11 · scope=S10,S11 · files=none

- [ ] 12.1 ⚠ irreversible (runs on GitHub's self-hosted runner, leaves the machine; ask Rue first): `gh workflow run nightly.yml --ref main`, then report the run URL and that it finished green with the `@nightly` tests passed ("Nightly ran green once")
- [ ] 12.2 Read-only: `gh api repos/Rue-Asha/Creative-Archive/rulesets` returns `[]` ("No ruleset needs changing"); the change's PR shows `checks / build-and-test` and its homelab e2e step time (design.md → P11: on overload, the `workers: 2` fallback by a fixer)
- [ ] 12.3 Read-only, after the next 5 merged PRs: the e2e-step median (≤ 400 s) and the run p90 (≤ 20 min) from `gh run view` timings ("PR e2e step is under 400 seconds")

## Follow-ups

- Known app defect, outside this change (design.md P9): on the entry pages (DetailPanel; screens Entry and Anime entry) the type pill (`.type-label`) runs past the viewport at 320 px (WCAG reflow). `e2e/a11y-floor.test.ts` excludes it for those screens at that width only; fix it in the app in a follow-up change.
