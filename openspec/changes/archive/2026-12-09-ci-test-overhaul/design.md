## Context

The e2e suite (61 files, ~8.2k lines) runs every device-independent test in both Playwright projects on one worker
against one `webServer`, with fixed waits in 10 files. In CI it is ~90 % of the run (PR median 15.6 min, p90 47 min on
`homelab-check`; e2e step 821 s). A red run carries no trace and is never retried, so a flake looks like a failure.
Many tests assert CSS values, geometry, durations or screenshots. The specs name the tests: ~300 scenarios carry
`- **proof:** e2e`, and 58 of 61 e2e files use `Scenario:` titles, so every move has to carry its spec line along.

Creative-Archive is the pilot for all five app repos; what works here becomes the flow-skill chore after Gate 2 and
then one small change per repo. The tarball does not change, so no release happens.

## Goals / Non-Goals

**Goals:** a red CI run can be diagnosed (S1); the suite only holds tests that prove behaviour (S2, S4); each test runs
once, in parallel, without fixed waits (S3, S5, S6); per-component and server behaviour moves to cheaper tiers with
evidence that nothing was lost (S7, S8, S9); long matrices run nightly (S10); the check has a meaningful name (S11);
specs keep pointing at the tests that prove them (S12).

**Non-Goals:** see proposal → Non-Goals. In short: no other repo, no flow-skill edits, no rulesets or `gh api` writes,
no job split, no visual regression, no app code, no dependency upgrades of Svelte/Vite/Vitest, no caches, no version
bump or tag.

## Decisions

Scope decisions (Gate 0, unchanged):

- Scope 1–7 of the audit, rolled out with Creative-Archive as pilot, then the other repos as separate small changes — WIP limit of 2; Rue's call.
- Check names `checks / build-and-test` — Rue picked this over three separate jobs; keeps one job and no artifact hand-off.
- Specs follow the tests (delta), scenarios for CSS/geometry/motion/screenshots are removed rather than re-tested — Rue's call; otherwise only throw-away tests could go.
- Tiering: `@smoke` marks critical tests, `@nightly` marks the long matrix; PR and push run everything except `@nightly` for now. Rue asked for "@smoke on PR, rest nightly"; narrowing PR to `@smoke` only becomes safe once S8 carries the logic, so the tag exists and the grep can be tightened later (one line in `gate.yml`).
- Rulesets are a collected follow-up; no `gh api` write calls in this change.
- No version bump and no tag for this change (`release: tag` in the repo's Harness is overridden for this change): no app code or tarball content changes, and a bump would redeploy the same app through Homelab. Gate 2 can veto this.
- The flow-skill update runs as its own chore after Gate 2 of this change.

Planning decisions:

- **P1 Wave order differs from the Gate 0 shape, for file ownership.** The S7 spike moves to wave 1: it touches only
  `vite.config.ts`, `package.json` and new test helpers, and build.md wants a spike's answer merged before the units it
  unblocks are briefed. S6 moves from wave 1 to wave 2 into the S5 unit: S3 (tags), S5 (import swap) and S6 (waits) all
  edit the same e2e files, so one unit owns `e2e/` per wave — unit 2 in wave 1 (tags, deletions), unit 4 in wave 2
  (fixture, imports, waits). The S10 machinery (`gate.yml` grep, `nightly.yml`, guard) moves to wave 2 (unit 6); its
  `@smoke` tags go with unit 2 (it already owns `e2e/` and replaces `smoke.test.ts` with a `@smoke` journey) and its
  `@nightly` tags with unit 10 (they sit in the S4 files). Four waves stay four.
- **P2 One owner per delta file per wave.** A capability's delta spec is one file, and a MODIFIED requirement carries
  its whole block, so two parallel units editing it would conflict. The harness, release and design-system deltas
  (S1–S3, S5–S7, S9–S11 and the S2 removals) are written now, at planning. The per-group deltas (S8, S4) are written by
  the unit that moves the tests, for the capabilities it owns that wave (tasks.md names them). A scenario in a
  capability the unit does not own goes into the unit's ledger (Contracts → Ledger) and the wave-4 owner writes it:
  `layout`, `motion`, `domain-pages`, `design-system` → unit 10; `entries` → unit 11. Only unit 3 may touch the harness
  delta in wave 1 (spike fallback); after that the harness, release and design-system deltas are frozen until wave 4.
- **P3 `component` is a proof tier.** `openspec/config.yaml`'s spec rule now reads `unit | component | e2e | manual`.
  Verify looks a `component` proof up like `unit` (the test runs in `npm run test:unit`). flow's verify.md does not know
  the word yet; that is the flow-skill chore's job.
- **P4 Tags are title suffixes** (`test('Scenario: X @both', …)`, `test.describe('… @phone', …)` for a whole file),
  as scope says. Projects route by regex: `desktop` → `grepInvert: /@phone\b/`, `phone` → `grep: /@phone\b|@both\b/`.
  Proof lines name tests without their tags; Verify's lookup is a substring match. `test.skip(info.project.name …)`
  lines go: a desktop-only skip becomes the default, a phone-only skip becomes `@phone`.
- **P5 Local `proof:full` runs everything, `@nightly` included.** Verify reads its output for every scenario, so it must
  hold the nightly tests too. Only `gate.yml` filters (`--grep-invert @nightly`); `nightly.yml` runs all.
- **P6 HTML report via the gate's CLI.** `test:e2e` passes `--reporter=list`, which overrides any config reporter, so
  the gate asks for `--reporter=list,html` itself (unit 1) and `package.json` stays out of wave 1's unit 2.
- **P7 Worker server helpers are pure and unit-tested.** Port, database path, stale-file removal and `/healthz` polling
  live in `scripts/e2e-server.ts` with `scripts/e2e-server.test.ts` (Vitest only collects `src/**` and `scripts/*`;
  a Vitest file under `e2e/` would be picked up by Playwright). `e2e/fixtures.ts` only wires them into a worker fixture
  and overrides `baseURL`.
- **P8 Guards read the real suite.** `scripts/e2e-tags.test.ts` runs `playwright test --list --reporter=json` (no
  server starts in list mode) for the routing scenarios and scans test sources for the static rules (tags vs
  `posture()`/`isMobile`/`hasTouch`/project name; `@phone`+`@both`; `@smoke`+`@nightly`). Its rule functions take a
  source string so each failure scenario is tested on an inline sample, plus one pass over `e2e/`.
  `scripts/e2e-config.test.ts` loads `playwright.config.ts` with and without `CI` and scans `e2e/` for imports, waits
  and wall-clock timing.
- **P9 axe exclusions instead of app fixes.** Changing app code is a non-goal. If axe finds a serious or critical
  violation on a core page, unit 10 excludes that rule for that selector in the test with a one-line reason and lists
  it at Gate 2; fixing it is a follow-up.
- **P10 Ports from wave 2 on.** With per-worker servers a run occupies `PORT … PORT + workers − 1`. flow-unit hands out
  `4700 + n`, adjacent across units, so builders from wave 2 on use `PORT = 4700 + 10·n` (unit 4 → 4740, unit 10 →
  4800; tasks.md header) and the main session keeps 4173/4174. Every local `proof:full` takes
  `flock /home/Rue/.cache/flow/proof-full.lock` (three builders × two workers × server + Chromium is too much at once).
- **P11 R2 is measured twice.** Locally in wave 2 (workers 1/2/3, wall time, `--repeat-each=3` at 3 workers) by
  unit 4; on `homelab-check` by the change's own PR run. If the runner chokes at 3, the fallback is `workers: 2` in CI —
  one line in `playwright.config.ts` plus the "CI runs three workers" scenario — done by the fixer at Ship.
- **P12 Spike fallback.** If `vitest-browser-svelte` + `@vitest/browser-playwright` do not run with Vitest 5 / Vite 8 /
  Svelte 5.57, unit 3 sets up the `component` project in node with `svelte/server` rendering, rewrites the harness
  delta's "Component tests" requirement (Chromium → server render; the transition scenario is removed with a reason),
  and writes into the S7 result below which group (a) files then stay e2e (anything with interaction). Units 7 and 8
  move only props-only rendering then.

## Contracts

- **Tags** (unit 2 sets them, unit 6 and 10 extend): `@phone`, `@both`, `@smoke`, `@nightly`, title suffixes (P4).
- **Component tests** (unit 3 creates, units 7–9 use, read-only for them): files `src/**/*.component.test.ts`, next to
  the component; project name `component`; the node project excludes that pattern. Render helpers and `$app/*` mocks
  live in `src/lib/testing/component.ts` (plus a setup file if the spike needs one). A unit that needs another mock
  adds it inside its own test file with `vi.mock`, never in the shared helper.
- **Worker fixture** (unit 4): `e2e/fixtures.ts` exports `test` (worker fixture `server: { port: number; db: string }`,
  `baseURL` overridden to it) and re-exports `expect`. With `E2E_COVERAGE=<dir>` set, the `page` fixture starts
  `page.coverage.startJSCoverage({ resetOnNavigation: false })` and on teardown writes the `stopJSCoverage()` entries as
  JSON to `<dir>/<testInfo.testId>-<project>.json`.
- **Coverage commands** (unit 5, used by units 7–9): `npm run coverage -- <vitest file filters>` writes
  `coverage/coverage-final.json` (istanbul format, v8 provider); `npm run coverage:e2e -- <e2e files>` builds the
  sourcemapped measurement build outside `build/`, runs those e2e files on it with `E2E_COVERAGE` and writes
  `coverage-e2e/coverage-final.json` mapped to `src/` files; `node scripts/coverage-diff.mjs <e2e.json> <unit.json>`
  prints every `src/` line covered in the first and not in the second and exits 1 if there is one.
- **Ledger** (units 2, 4, 7, 8, 9, 10 when they change a scenario's evidence in a capability they don't own; units
  7–9 always): `openspec/changes/ci-test-overhaul/ledger/U<n>.md` with
  `| capability | requirement | scenario | old proof | new proof or "removed: <reason>" | test (file › name) |` and, for
  S8 units, `## Coverage` with `| replaced e2e file | e2e lines covered | lost after replacement | verdict |` (server-tier
  files: the scenario mapping instead). Unit 11 merges the coverage sections into `coverage.md`; Verify copies that
  table into `verification.md` (Done criteria).
- **Group deltas**: MODIFIED copies the whole requirement from `openspec/specs/<cap>/spec.md`, changes only proof lines,
  drops removed scenarios (reason in the ledger) and keeps every other line; a requirement left with no scenario goes
  under REMOVED with Reason and Migration. `openspec validate ci-test-overhaul --strict` after every delta edit.

## Test disposition

Every e2e file, its owner per wave and where it ends up. "keep" files only get tags (unit 2), the fixture import and
waits (unit 4).

| e2e file | moves in | end state |
|---|---|---|
| `redesign-shots`, `test-routes`, `smoke` | unit 2 | deleted; hydration test → new `e2e/harness.test.ts`; reset/seed → `src/routes/__test/test-routes.test.ts` |
| `rating`, `progress`, `status`, `cards`, `placeholders` | unit 7 | component tests; geometry/colour checks removed |
| `form-controls`, `icons`, `handles`, `dialogs` (parts), `add-states`, `edit-states`, `entry-states`, `list-states`, `home-states`, `domain-states` | unit 8 | component tests; cross-page parts of `dialogs` stay e2e |
| `autofill`, `autofill-errors`, `artist-autofill`, `entry-form`, `entry-edit`, `delete`, `tags`, `settings` (parts) | unit 9 | unit tests on load/action/provider code (component where the behaviour is client-only, e.g. debounce); upload flows in `settings` stay e2e |
| `type-scale`, `nav-fit`, `phone-bar`, `night-stage`, `overlay-motion`, `transitions`, `subtabs`, `a11y-floor`, `fingerprint` | unit 10 | cut to `e2e/layout-smoke.test.ts` (overflow + axe); behavioural tests kept (e.g. phone bar hides on field focus, current pill, back restores scroll, view-transition check); a11y-floor's width matrix → `@nightly` |
| `journey` | unit 2 | keep, `@smoke` |
| `entry-image` | — | keep; "Upload an image in the form" `@smoke` (sharp from the tarball) |
| `nav` | unit 10 | keep; "One Main navigation at every width" `@nightly` if it stays a ≥4-size matrix |
| `artist-link`, `artist-manual`, `brands-shops`, `collection-popover`, `collection-reorder`, `collection-select`, `collections-index`, `collections`, `context-add`, `detail`, `domain-pages`, `globals`, `home`, `list-filters`, `list-select`, `lists`, `magazines`, `preview`, `resources`, `shelves`, `unsaved`, `worlds` | — | keep |

Group (b) replacements test server code; client coverage cannot see it, so their ledger lists the scenario mapping (R5).

## Removed scenarios (planning, S2)

| capability › requirement | scenario | reason |
|---|---|---|
| design-system › Fonts | Pages load no external resources | screenshot-run check on mockup pages; "App pages load nothing from other origins" covers the app |
| design-system › Redesign mockups | Every mockup screen is shot at three widths | screenshots of a finished design phase |
| design-system › Redesign mockups | Worst-case data switches the fixtures | mockup fixture check, mockups are done |
| design-system › Redesign mockups | Every world has a mood photo | fixture inventory of a finished design phase |
| design-system › Mockup photos | Every mockup photo is credited | fixture set is frozen; `CREDITS.txt` stays |
| harness › E2E projects and isolation | Each e2e test runs on phone and desktop | replaced by the tag routing scenarios (S3) |
| harness › E2E projects and isolation | Proof-full runs e2e on an isolated database | replaced by "Each worker gets its own server and database" (S5) |
| release › Version 0.3.0 | Package and lockfile carry 0.3.0, Release v0.3.0 published | requirement removed (one-off, `version.test.ts` is a version pin) |

## Risks / Trade-offs

- [R1 Vitest-browser packages untested against Vitest 5 / Vite 8 / Svelte 5.57] → spike in wave 1 (unit 3), fallback P12.
- [R2 3 workers × (server + SQLite + sharp) may overload `homelab-check`] → P11; retries from S1 are on from wave 1.
- [R3 Parallelism exposes hidden coupling] → unit 4 runs the no-reset files and the whole suite at 3 workers ×
  `--repeat-each=3` before it reports; traces from S1 diagnose what fails.
- [R4 The delta touches hundreds of scenarios] → split per group and per wave (P2), each with a ledger for review.
- [R5 Client-only coverage misses server-load replacements] → group (b) judged by scenario mapping.
- [R6 No release] → the Gate 0 decision; Gate 2 can veto.
- [R7 `nightly.yml` on the self-hosted runner] → `contents: read`, pinned actions, same security-baseline lint.
- [`__mockups` guard tests kept] → Rue's Gate 1 decision: `mockups-guard.test.ts` ("Mockup routes are hidden without
  the test flag"), the 404 case of `redesign-guard.test.ts` ("Redesign mockups are hidden without the test flag") and
  "Mockup photos stay out of the product" in `credits.test.ts` stay (< 1 s); the other `__mockups` tests are deleted.
- [Unit 4 is the heaviest unit (fixture, imports, waits, measurement)] → it is alone on `e2e/` in wave 2 by design;
  if it runs long, the orchestrator splits the waits task off to a fixer on the same branch.

## Migration Plan

Merge with `ship: merge`; no tag. After the merge: dispatch `nightly.yml` once (⚠, tasks group 12), then read the
e2e step timings of the next 5 PRs. Rollback is a revert of the merge; no data or deploy is involved.

## Open Questions

None blocking. Rue's call at Gate 1: keep the three `__mockups` production-guard tests (Risks); the rest are deleted per S2.

## S7 spike result

**Works; no fallback.** P12 is not needed, the harness delta's "Component tests" requirement stands as written, and
units 7 and 8 move group (a) in full.

- **Versions:** `vitest-browser-svelte` 3.1.0 (peer `vitest ^4 || ^5`, pulls `@testing-library/svelte-core` 1.1.3) and
  `@vitest/browser-playwright` 5.0.5 (it pins `vitest` to its own exact version, so it moves in lockstep with
  `vitest`, today 5.0.5), on Vite 8.3.5, Svelte 5.57.3, Kit 3.1.1 and Playwright 1.64.1's Chromium. Dev dependencies only.
- **Config:** `vite.config.ts` has `test.projects`, both `extends: true` (the `sveltekit()` plugin carries over):
  `unit` keeps today's includes and excludes `src/**/*.component.test.ts`; `component` includes only that pattern, runs
  `browser: { enabled: true, headless: true, provider: playwright(), instances: [{ browser: 'chromium' }] }` and has
  `setupFiles: ['src/lib/testing/component.ts']`.
- **Helper:** `src/lib/testing/component.ts` is the setup file and the helper in one. It `vi.mock`s `$app/navigation`,
  `$app/forms` and `$app/state` for every component test file, re-exports `render` from `vitest-browser-svelte`
  (async: `const screen = await render(C, props)`), and exports `navigation`, `forms` (the mocked modules, `vi.fn`s) and
  `appPage` (the mocked `page`, plain and non-reactive: set its fields before `render`). A `beforeEach` clears all
  mocks and resets `appPage`. Vitest loads a setup file as a module instance apart from the one a test imports, so the
  helper reads its exports from the mocked modules instead of holding state itself. Failure screenshots land in
  `.vitest/attachments/` (gitignored).
- **Transitions:** Svelte's `transition:` runs on the Web Animations API in Chromium; `expect.element(…)
  .not.toBeInTheDocument()` polls until the outro ends, and `onoutroend` fires. No fixed waits.
- **Run time:** the three probe tests take 0.7 s in `proof` (307 + 124 + 303 ms); the `component` project alone runs in
  1.1 s (Vitest duration, Chromium start included). The whole `test:unit` run (432 tests) takes 3.6 s.
