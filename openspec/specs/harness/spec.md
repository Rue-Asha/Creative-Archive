# harness Specification

## Purpose
TBD - created by archiving change build-creative-archive. Update Purpose after archive.
## Requirements
### Requirement: Proof commands
The repo SHALL provide `npm run proof` (the fingerprint guards `check-slop` and `check-drift`, svelte-check with `--fail-on-warnings`, build, vitest) and `npm run proof:full` (proof plus Playwright e2e). Both SHALL print the name of every passed test (vitest `--reporter=verbose`, Playwright `--reporter=list`) and exit non-zero on any failure.

#### Scenario: Proof prints test names and passes
- **WHEN** `npm run proof` runs on a clean checkout with all tests passing
- **THEN** the output lists each passed unit test by name and the command exits 0
- **proof:** manual (infrastructure; its output is the evidence every other unit relies on, read in U1's report)

#### Scenario: Proof fails on a failing check
- **WHEN** a typecheck error, build error, failing test, `check-slop` violation or edited vendored file is present
- **THEN** `npm run proof` and `npm run proof:full` exit non-zero
- **proof:** manual (infrastructure; proven once in U1 with a deliberate raw colour in a new file and a deliberate vendored edit, then reverted)

#### Scenario: Proof runs the fingerprint guards
- **WHEN** `package.json` is read
- **THEN** `proof` runs the slop check and `scripts/fingerprint/check-drift.mjs` before `npm run check`
- **proof:** unit

### Requirement: E2E projects and isolation
Playwright SHALL run two projects, `desktop` (1280×800) and `phone` (390×844, touch, mobile). A test SHALL run in
`desktop` only unless its title carries `@phone` (phone only) or `@both` (both projects); a test that depends on the
phone layout or on touch (it calls `posture()`, reads `isMobile`, `hasTouch` or the project name) SHALL carry one of the
two tags, and no test SHALL carry both. Each Playwright worker SHALL start its own built adapter-node server
(`node build`, from `$E2E_APP_DIR` when set) through the worker-scoped fixture in `e2e/fixtures.ts`, on port `$PORT`
(default 4173) plus its `workerIndex`, with `DATABASE_PATH=.e2e/<port>.db` (and that file's `-wal`/`-shm`) removed
before the server starts, and SHALL poll `/healthz` until it answers before the worker's first test. The config SHALL
have no `webServer` block and every e2e test file SHALL import `test` from `./fixtures`. The server SHALL get
`CREATIVE_ARCHIVE_TEST=1`, `PROTOCOL_HEADER=x-forwarded-proto`, `BODY_SIZE_LIMIT=17M` and `MOCKUP_PHOTOS_DIR` pointing at
the repo's `fixtures/mockups`, and every request SHALL send `x-forwarded-proto: http`. Playwright SHALL use 3 workers in
CI and 2 locally. In CI, `gate.yml` and `nightly.yml` SHALL set `PORT` for their job to 4200 or more. Every e2e test SHALL wait for `html[data-hydrated]` before interacting.

#### Scenario: Each worker gets its own server and database
- **WHEN** `PORT=4701 npm run proof:full` runs with two workers
- **THEN** each test's server listens on `4701 + workerIndex`, that server's database is `.e2e/<its port>.db`, and nothing is written under `data/`
- **proof:** e2e

#### Scenario: A replacement worker starts on its own port
- **WHEN** Playwright replaces a crashed worker and the new worker has `workerIndex` 3 while `PORT` is 4173
- **THEN** the fixture starts its server on 4176 with `.e2e/4176.db`
- **proof:** unit

#### Scenario: CI e2e ports stay clear of the runner instances' port range
- **WHEN** `gate.yml` and `nightly.yml` are read
- **THEN** each sets `PORT` for its job to a value of 4200 or more, because the `homelab-check` instances share one network namespace and each hands its jobs `PORT=4173+index`, so the workers' `PORT + workerIndex` would land on another repo's job port
- **proof:** unit ("Regression: CI e2e ports stay clear of the runner instances' PORT range")

#### Scenario: A stale worker database is removed
- **WHEN** `.e2e/<port>.db`, `.e2e/<port>.db-wal` and `.e2e/<port>.db-shm` exist from an earlier run and the worker for that port starts
- **THEN** all three files are deleted before the server starts, so the server creates a fresh database
- **proof:** unit

#### Scenario: Tests wait until the worker's server answers
- **WHEN** the fixture has started the server
- **THEN** it polls `/healthz` until it answers 200 before yielding, and when the server never answers within the timeout the worker fails with the server's output in the error
- **proof:** unit

#### Scenario: A taken port is refused
- **WHEN** a worker's port already has a listener, or the `/healthz` answer comes before the worker's own server has printed its listening line
- **THEN** the fixture fails with "already taken" in the first case, and in the second keeps waiting and fails with the server's output instead of testing against the foreign server
- **proof:** unit

#### Scenario: CI runs three workers, local runs two
- **WHEN** `playwright.config.ts` is loaded with `CI` set and without it
- **THEN** `workers` is 3 with `CI` set and 2 without
- **proof:** unit

#### Scenario: Every e2e file uses the worker fixture
- **WHEN** `playwright.config.ts` and every `e2e/*.test.ts` are read
- **THEN** the config has no `webServer` block, and every test file imports `test` from `./fixtures` and none imports `test` from `@playwright/test`
- **proof:** unit

#### Scenario: Tests without a reset are safe side by side
- **WHEN** the files that never call `reset()` (`icons`, `nav-fit`, `phone-bar`, `brands-shops`; `smoke` and `redesign-shots` are gone by then) run on three workers next to data tests, three times over
- **THEN** every test passes in each round
- **proof:** manual (one-off suite property: the `--workers=3 --repeat-each=3` run is recorded in unit 4's report and read at Gate 2)

#### Scenario: Untagged tests run on desktop only
- **WHEN** `playwright test --list` lists the suite
- **THEN** every test without `@phone` or `@both` in its title is listed under `desktop` and not under `phone`
- **proof:** unit

#### Scenario: Phone tests run on the phone only
- **WHEN** `playwright test --list` lists the suite
- **THEN** every test with `@phone` in its title is listed under `phone` and not under `desktop`
- **proof:** unit

#### Scenario: Tests tagged both run in both projects
- **WHEN** `playwright test --list` lists the suite
- **THEN** every test with `@both` in its title is listed once under `phone` and once under `desktop`
- **proof:** unit

#### Scenario: A phone-dependent test without a tag fails the guard
- **WHEN** the tag guard reads an e2e test that calls `posture()` or reads `isMobile`, `hasTouch` or the project name and carries neither `@phone` nor `@both`
- **THEN** the guard fails and names the file and the test
- **proof:** unit

#### Scenario: A test tagged phone and both fails the guard
- **WHEN** the tag guard reads an e2e test whose title carries both `@phone` and `@both`
- **THEN** the guard fails and names the file and the test
- **proof:** unit

#### Scenario: App is hydrated before tests interact
- **WHEN** a page is opened with the `open` helper
- **THEN** the helper resolves only after `html[data-hydrated]` is present
- **proof:** e2e

### Requirement: Database and migrations
The server SHALL open the SQLite database at `DATABASE_PATH` (default `./data/creative-archive.db`) with WAL and
foreign keys on, create its directory if missing, and apply every not yet applied `migrations/NNNN_*.sql` file in
name order, each in its own transaction recorded in `schema_migrations`, at startup. Each migration SHALL run with
foreign keys off, so rebuilding a table cascades nothing; before its commit `PRAGMA foreign_key_check` SHALL report no
row, otherwise the migration SHALL be rolled back, stay unrecorded and fail naming itself. Foreign keys SHALL be on
again after `migrate` returns or throws.

#### Scenario: Fresh database gets the schema
- **WHEN** the server opens a database file that does not exist
- **THEN** every migration is applied and recorded in `schema_migrations`
- **proof:** unit

#### Scenario: Only new migrations run on an existing database
- **WHEN** a database already has `0001_images.sql` recorded and a new migration file exists
- **THEN** only the new migration runs
- **proof:** unit

#### Scenario: Failing migration stops the server
- **WHEN** a migration contains invalid SQL and the built server starts
- **THEN** the server exits non-zero naming the failing migration, and the database keeps no part of that migration
- **proof:** unit

#### Scenario: Server starts from any working directory
- **WHEN** the built server is started from a directory other than the package root
- **THEN** it finds `migrations/` next to `package.json` and answers `/healthz` with 200
- **proof:** unit

#### Scenario: Migration that breaks a foreign key is rolled back
- **WHEN** `migrate` runs a migration that inserts an `entry_tags` row pointing at a missing entry
- **THEN** it throws an error naming that migration, the row is not stored and the migration is not recorded
- **proof:** unit

#### Scenario: Foreign keys are on after migrating
- **WHEN** `migrate` has applied the migrations, and when it has thrown on a failing one
- **THEN** `PRAGMA foreign_keys` reads 1 in both cases
- **proof:** unit

### Requirement: Health route
`GET /healthz` SHALL answer 200 `ok` when the database answers a query and 503 otherwise.

#### Scenario: Healthy server answers 200
- **WHEN** `/healthz` is requested on a running server
- **THEN** the response is 200 with body `ok`
- **proof:** unit

#### Scenario: Unreadable database answers 503
- **WHEN** the database cannot answer a query
- **THEN** `/healthz` answers 503
- **proof:** unit

### Requirement: Test-only routes
`POST /__test/reset`, `POST /__test/seed`, `GET /__test/counts` and `GET /__test/image/[name]` SHALL exist only for e2e and answer 404 unless `CREATIVE_ARCHIVE_TEST=1`. Reset SHALL delete every row of every table. Seed SHALL insert the entries (with tags, status, rating, progress, artist link, generated image, explicit timestamps), collections and hero images it is given and return the ids of the entries and collections. Counts SHALL return the row count of every table and, so a test can tell which status event a save wrote, the status events per status as `status_events.<status>`. The image route SHALL return a small generated PNG.

#### Scenario: Test routes answer 404 without the test flag
- **WHEN** a test route handler runs while `CREATIVE_ARCHIVE_TEST` is not `1`
- **THEN** it responds 404 and changes nothing
- **proof:** unit

#### Scenario: Reset empties the archive
- **WHEN** entries, collections and a hero were seeded and `POST /__test/reset` is called
- **THEN** `GET /__test/counts` reports 0 for entries, tags, entry_tags, status_events, collections, collection_entries, heroes and images
- **proof:** unit

#### Scenario: Seed returns the ids of what it inserted
- **WHEN** `POST /__test/seed` is called with an artist, an album linked to it by index and one collection holding the album
- **THEN** the response lists two entry ids and one collection id, and `GET /__test/counts` reports 2 entries, 1 collection and 1 collection entry
- **proof:** unit

### Requirement: Test-mode fakes
With `CREATIVE_ARCHIVE_TEST=1` the server SHALL use the fake provider for every search and the fake remote for every
page and image fetch, so tests never reach the network; without the flag it SHALL use the real providers and the real
remote.

#### Scenario: Test mode uses the fake provider and remote
- **WHEN** `providerFor('album')` and `getRemote()` are called with `CREATIVE_ARCHIVE_TEST=1`
- **THEN** they return the fake provider and the fake remote, and searching albums for "Blonde" returns Blonde by Frank Ocean without a network call
- **proof:** unit

#### Scenario: Production mode never uses the fakes
- **WHEN** `providerFor` and `getRemote()` are called without the test flag
- **THEN** they return the Deezer, AniList and Open Library providers and the safe-fetch remote
- **proof:** unit

### Requirement: Package script
`npm run package` SHALL build the app and write `dist/creative-archive-<version>.tgz` plus its `.sha256`. The tarball
SHALL hold exactly one top-level directory `creative-archive-<version>/` containing only `build/`, `migrations/`,
`node_modules/` (production, including sharp's linux-x64 binaries once U7 adds sharp), `package.json` and
`package-lock.json`.

#### Scenario: Package produces a verifiable tarball
- **WHEN** `npm run package` runs
- **THEN** `dist/` holds the tgz and a `.sha256` file that `sha256sum -c` accepts, and the tgz's top-level directory lists exactly the five entries above
- **proof:** unit

### Requirement: Harness declaration
`AGENTS.md` SHALL describe the app and the Kit 3 conventions and contain `## Harness` declaring proof
`npm run proof`, proof-full `npm run proof:full`, run `npm run dev` → http://localhost:5173, package, `ship: merge`
and `release: tag`, followed by the e2e paragraph (projects and their `@phone`/`@both` tags, the per-worker server
fixture with `.e2e/<port>.db` and the worker counts, CI retries and traces, test flag, proxy header,
`BODY_SIZE_LIMIT`, `data-hydrated` wait, reset-first, the `@smoke`/`@nightly` tiers, the component test project and the
coverage commands). The README SHALL cover setup, checks, the coverage commands and the env vars `PORT`, `HOST`,
`DATABASE_PATH`, `PROTOCOL_HEADER`, `BODY_SIZE_LIMIT`, `CREATIVE_ARCHIVE_TEST`, `MOCKUP_PHOTOS_DIR`.

#### Scenario: Harness declared with merge and tag policy
- **WHEN** `AGENTS.md` is read
- **THEN** its `## Harness` section lists `proof`, `proof-full`, `run`, `package`, `ship: merge` and `release: tag` and the e2e paragraph follows, naming the tags, the per-worker fixture, the worker counts, CI retries and traces, the tiers, the component project and the coverage commands
- **proof:** manual (documentation; checked by reading the file at Gate 2)

#### Scenario: README documents setup and env vars
- **WHEN** `README.md` is read
- **THEN** it explains install, dev, proof, package, the coverage commands and every env var listed above
- **proof:** manual (documentation; checked by reading the file at Gate 2)

### Requirement: Entries table accepts magazines
Migration `0003_magazine.sql` SHALL rebuild `entries` so its `type` CHECK allows `magazine` and its status CHECK
requires a null status for magazines, keeping every row with its id and values, the indexes `entries_external`,
`entries_type_created` and `entries_updated`, the self-reference `artist_id` and every foreign key from `entry_tags`,
`status_events` and `collection_entries`. A fresh database and a migrated one SHALL end with the same schema.

#### Scenario: Existing database migrates without loss
- **WHEN** a database at `0002_core.sql` holds entries of all 11 earlier types (with an artist link, an image, progress, a rating, a kind, details and a note), tags on several entries, status events, two collections with entries and a hero, and `migrate` then applies `0003_magazine.sql`
- **THEN** every data table holds the same rows with the same values as before, ordered by rowid; `PRAGMA foreign_key_check` returns no row and `PRAGMA integrity_check` returns "ok"
- **proof:** unit

#### Scenario: Foreign keys still bind after the rebuild
- **WHEN** after migrating that database the artist entry and a tagged entry with events and collection links are deleted
- **THEN** the album's `artist_id` becomes null with `artist_name` kept, and the deleted entry's `entry_tags`, `status_events` and `collection_entries` rows are gone while the other entries' rows remain
- **proof:** unit

#### Scenario: Migration 0003 runs once
- **WHEN** `migrate` runs again on the migrated database
- **THEN** `schema_migrations` lists `0003_magazine.sql` exactly once and every data table is unchanged
- **proof:** unit

#### Scenario: Fresh and migrated databases share one schema
- **WHEN** the `sqlite_master` rows (type, name, sql) of a fresh database and of the migrated one are compared
- **THEN** they are equal, the three `entries` indexes among them
- **proof:** unit

#### Scenario: Database accepts a magazine only without a status
- **WHEN** a fresh database gets a magazine with a null status, one with status `done` and one with status `owned`
- **THEN** the first is stored and the other two fail the CHECK
- **proof:** unit

### Requirement: E2E failure diagnosis
In CI (`CI` set) Playwright SHALL retry a failed test once and keep its trace (`trace: 'retain-on-failure'`); locally it
SHALL not retry. A test that fails and then passes on its retry SHALL
leave the run green and be reported as flaky.

#### Scenario: CI retries a failing e2e test once
- **WHEN** `playwright.config.ts` is loaded with `CI` set
- **THEN** `retries` is 1 and `use.trace` is `retain-on-failure`
- **proof:** unit

#### Scenario: Local e2e runs do not retry
- **WHEN** `playwright.config.ts` is loaded without `CI`
- **THEN** `retries` is 0
- **proof:** unit

#### Scenario: A test that passes on retry is flaky, not red
- **WHEN** a test that fails on its first attempt and passes on its second runs under the repo's CI retry setting
- **THEN** Playwright exits 0 and its JSON report marks the test `flaky`
- **proof:** unit

### Requirement: E2E waits on conditions
E2E tests and helpers SHALL NOT use `waitForTimeout` or `networkidle`; they SHALL wait with auto-waiting assertions,
`expect.poll` or a response wait. A check that something does not happen SHALL use `expect.poll` with an explicit
window. E2E tests SHALL NOT measure time with `Date.now` or `performance.now`.

#### Scenario: No fixed waits in e2e
- **WHEN** every file under `e2e/` is read
- **THEN** none contains `waitForTimeout` or `networkidle`
- **proof:** unit

#### Scenario: No wall-clock timing in e2e
- **WHEN** every file under `e2e/` is read
- **THEN** none calls `Date.now` or `performance.now`
- **proof:** unit

#### Scenario: A stray save is caught within an explicit window
- **WHEN** a test awaits `countSaves` with the number of saves it made
- **THEN** the helper waits for that many answers and then polls with `expect.poll` over an explicit window, failing as soon as one more save is sent
- **proof:** e2e ("Scenario: Failed save in the popover shows a toast and reverts")

### Requirement: Test tags and tiers
A test whose title carries `@smoke` SHALL be a critical journey or the tarball runtime test; a test whose title carries
`@nightly` SHALL be a long matrix test (widths × screens). No test SHALL carry both. The suite SHALL hold no throw-away
tests: no screenshot-only e2e, no e2e duplicate of a unit test, no version pin test.

#### Scenario: Critical journeys are tagged smoke
- **WHEN** `playwright test --list --grep @smoke` lists the suite
- **THEN** it lists every test in `e2e/journey.test.ts` and "Scenario: Upload an image in the form", the test that needs sharp from the tarball's `node_modules`
- **proof:** unit

#### Scenario: A test tagged smoke and nightly fails the guard
- **WHEN** the tag guard reads an e2e test whose title carries both `@smoke` and `@nightly`
- **THEN** the guard fails and names the file and the test
- **proof:** unit

#### Scenario: Long matrix tests are tagged nightly
- **WHEN** `playwright test --list` lists the suite with `--grep @nightly` and with `--grep-invert @nightly`
- **THEN** the width matrix of "No horizontal page scroll from 320 to 1920" is listed only with `--grep @nightly`, and the overflow smoke only with `--grep-invert @nightly`
- **proof:** unit

#### Scenario: Throw-away tests are gone
- **WHEN** the repo's files are listed
- **THEN** `e2e/redesign-shots.test.ts`, `e2e/test-routes.test.ts`, `e2e/smoke.test.ts`, `scripts/version.test.ts` and `src/routes/__mockups/redesign/wire/list/parts/wire-screens.test.ts` are absent, while the `src/routes/__mockups/` routes and the three guard tests (`mockups-guard.test.ts`, `redesign-guard.test.ts`, `credits.test.ts`) are still there
- **proof:** unit

### Requirement: Component tests
Vitest SHALL run a second project, `component`, next to the node `unit` project: it SHALL render Svelte components in
Chromium through `vitest-browser-svelte` and `@vitest/browser-playwright`, pick up `src/**/*.component.test.ts`, mock the
`$app/*` modules a component imports, and run in `npm run test:unit`, so `proof` runs it. The component project SHALL
stay under about one minute.

#### Scenario: Component tests run in Chromium in proof
- **WHEN** `npm run test:unit` runs
- **THEN** the verbose output lists the `component` project's tests as passed, and a component test reports a Chromium user agent and a rendered, clickable component
- **proof:** component

#### Scenario: A component that imports app modules renders with mocks
- **WHEN** a component test renders a component that imports from `$app/navigation` or `$app/state`
- **THEN** it renders with the mocked modules, and a call the component makes to the mocked navigation is recorded
- **proof:** component

#### Scenario: A Svelte transition completes in a component test
- **WHEN** a component test toggles an element that has a Svelte `transition:` off
- **THEN** the element is removed from the DOM once the transition ends, without a fixed wait
- **proof:** component

#### Scenario: The component project stays under a minute
- **WHEN** `npm run test:unit` runs after the last test group has moved
- **THEN** the `component` project's duration in the output is under about 60 s
- **proof:** manual (timing; read from the proof output at Gate 2)

### Requirement: Tests at the lowest tier
A scenario whose behaviour lives in one component SHALL be proven by a component test, one whose behaviour lives in a
server load, form action or pure function by a unit test; e2e SHALL keep journeys across pages, the runtime against the
tarball and behaviour that needs the whole app. An e2e file SHALL be deleted only after every scenario it proved has its
replacement passing in `proof` (or is removed with a reason in its group's ledger) and the coverage comparison shows no
client line it covered left uncovered. Every scenario's proof line SHALL name the tier that holds its test.

#### Scenario: A replaced e2e file is deleted only after its replacement covers it
- **WHEN** an e2e file listed in design.md → Test disposition has been deleted
- **THEN** every scenario it proved names a component or unit test that passes in `proof`, or is removed with a reason in the group ledger, and `coverage.md` shows no client line of that file's coverage left uncovered (server-tier replacements: a scenario mapping instead)
- **proof:** manual (cross-file evidence; Verify's scenario table and `coverage.md`, read at Gate 2)

#### Scenario: Journeys stay end to end
- **WHEN** `npm run proof:full` runs after the last group has moved
- **THEN** its list output still shows the tests of `journey`, `nav`, `unsaved`, `collection-reorder` and `list-select`
- **proof:** manual (suite structure; read from the proof:full list output at Gate 2)

#### Scenario: Every scenario of the change names a passing test
- **WHEN** Verify collects every scenario of this change's delta specs
- **THEN** each `unit`, `component` or `e2e` proof line finds its test passed in the proof output, and the scenario table shows no gap
- **proof:** manual (Verify's Layer 2 table in `verification.md`)

### Requirement: Coverage evidence
`npm run coverage` SHALL run the `unit` and `component` projects with `@vitest/coverage-v8` and write a per-file report.
A measurement-only e2e coverage command SHALL build a separate sourcemapped build, run the e2e suite against it with
Chromium JS coverage collected per test, and map it to source files. Neither SHALL run in CI, and the release build
SHALL carry no sourcemaps. Server-load code is not covered by client coverage; its replacements are judged by scenario
mapping.

#### Scenario: Unit and component coverage per file
- **WHEN** `npm run coverage` runs
- **THEN** it writes a per-file report under `coverage/` that lists `.ts` and `.svelte` files under `src/lib/`
- **proof:** manual (measurement tool; run once at Gate 2)

#### Scenario: E2E client coverage comes from a sourcemapped measurement build
- **WHEN** the e2e coverage command runs for one e2e file
- **THEN** it builds outside `build/` with sourcemaps, runs that file against the measurement build and writes per-source-file client coverage
- **proof:** manual (needs a full build and e2e run; its output is in `coverage.md`)

#### Scenario: Raw Chromium coverage maps to source files
- **WHEN** the converter reads a recorded Chromium JS coverage file of a page served by the measurement build
- **THEN** it reports covered and uncovered lines per original `src/` file, not per bundled chunk
- **proof:** unit

#### Scenario: Coverage diff names lines lost by a replacement
- **WHEN** the diff script compares an e2e file's coverage with its replacement's coverage, and one line was covered only by the e2e file
- **THEN** it prints that source file and line and exits non-zero; with no such line it exits 0
- **proof:** unit

#### Scenario: The release build carries no sourcemaps
- **WHEN** `build/` is listed after `npm run build`
- **THEN** it holds no `.map` file
- **proof:** unit

#### Scenario: Coverage is not a CI gate
- **WHEN** every workflow under `.github/workflows/` is read
- **THEN** none runs `npm run coverage` or the e2e coverage command
- **proof:** unit

#### Scenario: Server-tier replacements are judged by scenario mapping
- **WHEN** `coverage.md` is read
- **THEN** each e2e file replaced by server-tier unit tests lists its scenarios with their new tests instead of client coverage
- **proof:** manual (cross-file evidence; read at Gate 2)

