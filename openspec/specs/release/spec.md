# release Specification

## Purpose
TBD - created by archiving change build-creative-archive. Update Purpose after archive.
## Requirements
### Requirement: CI workflow
`.github/workflows/ci.yml` (workflow `ci`) SHALL run on `pull_request` targeting `main` only and never on `push`, with `contents: read`, and run the picker as job `pick` (`Rue-Asha/ci/.github/workflows/picker.yml@86931b404e7264ef6d17b4d0c06db8d60c94572c # v1.3.0`, secrets `RUNNER_PICKER_APP_ID` / `RUNNER_PICKER_APP_KEY`) and call `.github/workflows/gate.yml` from its job `checks` (`needs: pick`, `if: ${{ !cancelled() }}`) on the runner `${{ needs.pick.outputs.runner || '"ubuntu-24.04"' }}`, so a failed pick still runs the checks on `ubuntu-24.04`; the gate's job `build-and-test` SHALL be the check `checks / build-and-test` (shown as `ci / checks / build-and-test`). Its concurrency group SHALL be `ci-${{ github.event.pull_request.number }}` with `cancel-in-progress: true`: a newer run for the same pull request cancels the one still running and runs for different pull requests do not cancel each other. The gate SHALL run `npm ci`, install Playwright Chromium, run `npm run check`, `npm run package`, `npm run test:unit`, verify the tarball's sha256, run every e2e test except `@nightly` against the unpacked tarball (`E2E_APP_DIR`), and upload `playwright-report/` and `test-results/` when a step fails, building the app exactly once. It SHALL NOT upload the tarball: `release.yml` builds its own. The file names `ci.yml`, `gate.yml`, `release.yml` and the concurrency group prefix `ci-` SHALL stay. The fleet requirements `No CI workflow runs on push to main` and `The gate still tests the packaged tarball and uploads nothing for releases` in Homelab-Managment's change `ci-overhaul` (`ci-fleet`) hold the shared text. `ci.yml` SHALL call
`Rue-Asha/ci/.github/workflows/security-baseline.yml@86931b404e7264ef6d17b4d0c06db8d60c94572c # v1.3.0` without `needs: pick`, so the baseline always runs on GitHub-hosted. The fleet requirements `Callers use the pick result for checks and never for releases` (`runner-picker`) hold the shared text. Every `uses:`
SHALL be pinned to a full commit SHA with the version in a comment (Cooking-Hub's pins), `actions/checkout` SHALL use
`persist-credentials: false`, and no dependency cache SHALL be used.

#### Scenario: Workflow actions are pinned to commit SHAs
- **WHEN** every workflow file under `.github/workflows/` is read
- **THEN** the files are `ci.yml`, `gate.yml`, `nightly.yml` and `release.yml`, each `uses:` of a remote action or workflow ends in `@<40 hex chars> # v…`, each `actions/checkout` step sets `persist-credentials: false`, and no step uses a `cache:` input
- **proof:** unit

#### Scenario: The check is named checks / build-and-test
- **WHEN** `ci.yml` and `gate.yml` are read
- **THEN** `ci.yml` is named `ci` and its job `checks` calls `./.github/workflows/gate.yml`, and the gate's only job has id and name `build-and-test`; no job is named `ci` any more
- **proof:** unit

#### Scenario: Check jobs wait for the pick
- **WHEN** `ci.yml` and `nightly.yml` are read
- **THEN** every heavy check job declares `needs: pick` and `if: ${{ !cancelled() }}` and takes its runner from `needs.pick.outputs.runner || '"ubuntu-24.04"'`, the `security-baseline` call has no `needs: pick` and no `runner` input, and `release.yml` has no `pick` job and no reference to `needs.pick`, and the `pick` job of `ci.yml` and `nightly.yml` grants itself `contents: read` and `actions: read`, which the picker's own job requests
- **proof:** unit ("Scenario: Check jobs wait for the pick" in `scripts/workflows.test.ts`)

#### Scenario: A pick job that fails still runs the checks
- **WHEN** the `pick` job fails or is lost before it sets an output
- **THEN** the `checks` job still runs, on `ubuntu-24.04`, and reports `checks / build-and-test`
- **proof:** unit ("Scenario: A pick job that fails still runs the checks" in `scripts/workflows.test.ts` asserts the `!cancelled()` condition and the fallback expression); manual (a cancelled or failed pick on a live PR after rollout)

#### Scenario: CI triggers on pull requests only
- **WHEN** `ci.yml` is read
- **THEN** its `on:` has `pull_request` with `branches: [main]` and no `push`, and its concurrency group is `ci-${{ github.event.pull_request.number }}` with `cancel-in-progress: true`
- **proof:** unit

#### Scenario: The gate uploads no release tarball
- **WHEN** `gate.yml` is read
- **THEN** it runs `npm run package`, `sha256sum -c` and e2e with `E2E_APP_DIR`, and no step uploads an artifact named `release-tarball`
- **proof:** unit

#### Scenario: A failed run uploads the report and traces
- **WHEN** `gate.yml` is read
- **THEN** the e2e step asks Playwright for the `list` and `html` reporters, and after it a pinned `actions/upload-artifact` step with `if: failure()` uploads `playwright-report/` and `test-results/`
- **proof:** unit

#### Scenario: A green run uploads no report
- **WHEN** `gate.yml` is read
- **THEN** the report upload step's only condition is `failure()`, so a green run skips it, and no other step uploads `playwright-report/` or `test-results/`
- **proof:** unit

#### Scenario: PR runs skip nightly tests
- **WHEN** `gate.yml` is read
- **THEN** its e2e step runs the suite with `--grep-invert @nightly` and no other filter
- **proof:** unit

#### Scenario: CI is green on the change's PR
- **WHEN** the change's pull request is opened on GitHub
- **THEN** the `checks / build-and-test` check and the `security-baseline` jobs pass
- **proof:** manual (runs on GitHub; the change's own PR shows the checks green)

#### Scenario: A red CI run has a downloadable trace
- **WHEN** a CI run of this repo goes red in the e2e step
- **THEN** its run page offers the report artifact, and the trace of the failed test opens in the Playwright trace viewer
- **proof:** manual (runs on GitHub; read from the first red run after the change, otherwise from the workflow at Gate 2)

#### Scenario: Superseded PR run is cancelled
- **WHEN** a second commit is pushed to a pull request branch while its `ci` run is still running
- **THEN** the earlier run ends as cancelled and the new run starts
- **proof:** unit ("Scenario: CI triggers on pull requests only" asserts the group and `cancel-in-progress: true`); manual (proven by pushing twice to a PR)

#### Scenario: E2E runs against the unpacked tarball
- **WHEN** the gate job runs
- **THEN** its log shows one `vite build`, the e2e step runs with `E2E_APP_DIR` set to the unpacked tarball, and the image tests pass there (sharp loads from the tarball's `node_modules`)
- **proof:** manual (runs on GitHub; read from the change's PR run log)

#### Scenario: PR e2e step is under 400 seconds
- **WHEN** the e2e step durations of the first 5 PRs merged after this change are read from their homelab runs
- **THEN** their median is at most 400 s and the p90 of the whole run is at most 20 min
- **proof:** manual (post-merge measurement over 5 PRs; read-only `gh run view` timings)

#### Scenario: No ruleset needs changing
- **WHEN** `gh api repos/Rue-Asha/Creative-Archive/rulesets` is read
- **THEN** it returns an empty list, so no required check refers to `ci / ci`
- **proof:** manual (read-only API call at Gate 2)

### Requirement: Dependabot
`.github/dependabot.yml` SHALL have exactly one entry, `github-actions` for `/`, checked monthly, with one group matching every update (`patterns: ["*"]`). It SHALL NOT configure `npm`, so the `typescript` major ignore goes away; npm security updates keep arriving through automated security fixes. The fleet requirement `Dependabot proposes action updates monthly and npm security fixes only` (`ci-fleet`) holds the shared text.

#### Scenario: One grouped monthly actions entry
- **WHEN** `.github/dependabot.yml` is read
- **THEN** it has one `updates` entry for `github-actions`, `interval: monthly`, one group with `patterns: ["*"]`, and no `npm` entry
- **proof:** unit ("Scenario: One grouped monthly actions entry" in `scripts/workflows.test.ts`)

### Requirement: Release workflow
`.github/workflows/release.yml` SHALL run on `v*` tags with the jobs `check-tag`, `build`, `smoke`, `publish` and `bump`, in that order, all but the `bump` reusable call on `ubuntu-24.04`. `check-tag` SHALL run `scripts/release/check-tag.sh` (tag equals `v` + `package.json` version, tagged commit is an ancestor of `origin/main`) and SHALL NOT look for a CI run; no job SHALL need `actions: read`. `build` SHALL build the tarball itself (`npm ci`, `npm run package`, checksum) and upload it as `release-tarball` of the same run. `publish` (`needs: [build, smoke]`) SHALL download that artifact, verify the checksum, attest build provenance and run `gh release create --verify-tag --generate-notes` with the tarball and `.sha256`; there is no GHCR image. `bump` is `Rue-Asha/ci/.github/workflows/bump-pin.yml@7b49f3dcf37c61aea3722e68917bc06db507f386 # v1.1.0`
with `app: creative-archive`, `host_vars_path: ansible/inventory/host_vars/creative-archive01/vars.yml`,
`variable: creative_archive_version`, secrets `HOMELAB_BUMP_APP_ID` / `HOMELAB_BUMP_APP_KEY`, unchanged. The fleet requirements `check-tag gates the release on version and ancestry`, `The release run builds its own tarball on GitHub-hosted` and `publish ships the tarball from the same run` in Homelab-Managment's change `ci-overhaul` (`app-release`) hold the shared text.

#### Scenario: A tag that doesn't match the version fails
- **WHEN** tag `v9.9.9` is pushed and `package.json` `version` is `0.1.0`
- **THEN** `check-tag.sh` exits non-zero naming both versions, and `build`, `smoke`, `publish` and `bump` do not run
- **proof:** unit ("Scenario: A tag that doesn't match the version fails" in `scripts/release.test.ts`)

#### Scenario: A tag on a feature branch fails
- **WHEN** the tag points at a commit that is not an ancestor of `origin/main`
- **THEN** `check-tag.sh` exits non-zero with `<tag> (<sha>) is not on origin/main` and nothing is built or published
- **proof:** unit ("Scenario: A tag on a feature branch fails" in `scripts/release.test.ts`)

#### Scenario: A matching tag on main passes
- **WHEN** the tag equals `v` + the version and the commit is on `origin/main`
- **THEN** `check-tag.sh` exits 0 and `build` starts
- **proof:** unit ("Scenario: A matching tag on main passes" in `scripts/release.test.ts`)

#### Scenario: Release builds its own tarball
- **WHEN** `release.yml` is read
- **THEN** job `build` needs `check-tag`, runs on `ubuntu-24.04`, runs `npm ci`, `npm run package` and `sha256sum -c`, has no `cache:` and uploads `release-tarball`; `publish` needs `build` and `smoke` and downloads `release-tarball` without `run-id`; the file has no `gh run list`, no `--workflow ci.yml`, no `run-id:` and no `actions: read`
- **proof:** unit ("Scenario: Release builds its own tarball" in `scripts/workflows.test.ts`)

#### Scenario: Release jobs run on GitHub-hosted only
- **WHEN** any job of `release.yml` is read
- **THEN** its `runs-on` is `ubuntu-24.04` (or it is the `bump` reusable call) and nothing references `needs.pick` or `homelab-check`
- **proof:** unit ("Scenario: Release jobs run on GitHub-hosted only" in `scripts/workflows.test.ts`)

#### Scenario: Every setup-node step disables the package-manager cache
- **WHEN** every workflow file under `.github/workflows/` is read, `release.yml` included
- **THEN** each `actions/setup-node` step sets `package-manager-cache: false`, so no build or smoke job restores or saves a cache that could poison the release
- **proof:** unit ("Scenario: Every setup-node step disables the package-manager cache" in `scripts/workflows.test.ts`)

#### Scenario: A failed smoke publishes nothing
- **WHEN** the `smoke` job fails
- **THEN** `publish` and `bump` do not run and no release or bump PR appears
- **proof:** unit ("Scenario: Release builds its own tarball" asserts `publish` needs `build` and `smoke`); manual (GitHub `needs` semantics)

#### Scenario: Release publishes the tarball its own run built
- **WHEN** tag `v0.1.0` is pushed on a `main` commit and `package.json` `version` is `0.1.0`
- **THEN** the release holds `creative-archive-0.1.0.tgz` and its `.sha256` built by that run's `build` job, and the release run contains no gate job
- **proof:** manual (runs on GitHub after the ship-time tag push)

#### Scenario: Bump fails until the deploy change exists
- **WHEN** `v0.1.0` is released before Homelab-Managment has `ansible/inventory/host_vars/creative-archive01/vars.yml`
- **THEN** the `publish` job succeeds and the `bump` job fails, which is accepted until `creative-archive-deploy` lands
- **proof:** manual (runs on GitHub after the ship-time tag push; the run page shows both results)

### Requirement: Release runbook
`docs/release.md` SHALL describe how a release is cut (bump version in the change, merge, tag `v<version>` on the merge commit, `release.yml` `check-tag` → `build` → `smoke` → `publish` → `bump`; no push run, no artifact expiry) and list every outward step this change needs at ship, in order, each marked ⚠ with its exact command or setting: create the repo `Rue-Asha/Creative-Archive` and push the bootstrap `main`; register the repo in
Homelab-Managment's check runner (`check_runner_repos`) before the PR; secrets `HOMELAB_BUMP_APP_ID` /
`HOMELAB_BUMP_APP_KEY`; the `main` ruleset in Cooking-Hub shape (required `checks / build-and-test` and
`security-baseline / {workflow-lint,secret-scan,dependency-review}`, no deletion, no non-fast-forward); push the
branch, PR, merge; tag `v0.1.0`; and a pointer to `creative-archive-deploy` (LXC, role, nginx
`client_max_body_size 17m`, `BODY_SIZE_LIMIT=17M`, sqlite backups). The README SHALL link to it.

#### Scenario: Runbook lists the outward steps
- **WHEN** `docs/release.md` is read
- **THEN** it lists each outward step above in order, each with ⚠ and the exact command or setting
- **proof:** manual (documentation; checked by reading the file at Gate 2)

#### Scenario: Runbook names the new check
- **WHEN** `docs/release.md` and `README.md` are read
- **THEN** the ruleset JSON requires the context `checks / build-and-test`, the text names `checks / build-and-test`, `ci / ci` appears nowhere, the release jobs are listed in order `check-tag`, `build`, `smoke`, `publish`, `bump`, and neither file mentions a push run, artifact expiry or retention
- **proof:** unit

### Requirement: Nightly e2e workflow
`.github/workflows/nightly.yml` SHALL run on a cron schedule and on `workflow_dispatch` with workflow-level `permissions: contents: read` (the `pick` job adds `actions: read` for the picker),
in one job `nightly-e2e` that builds the app and runs every e2e test including `@nightly`. The workflow SHALL run the
picker as job `pick` like `ci.yml`, and `nightly-e2e` SHALL declare `needs: pick` and `if: ${{ !cancelled() }}` and run on
`${{ fromJSON(needs.pick.outputs.runner || '"ubuntu-24.04"') }}`, without a container. `actions/setup-node` SHALL set the
exact Node version `22.24.0`, the same string as in `gate.yml` and the release `build` job, and `npx playwright install
chromium` SHALL stay; the fleet requirement `App gate and nightly jobs pin the exact Node version` (`ci-fleet`) holds the shared
text. Its actions SHALL be pinned like the other workflows, with `persist-credentials: false` and no cache. A red
nightly SHALL upload `playwright-report/` and `test-results/` (the traces) as an artifact when a step fails, and SHALL only
show in the Actions tab: it opens no pull request or issue.

#### Scenario: Nightly runs every e2e test
- **WHEN** `nightly.yml` is read
- **THEN** it triggers on `schedule` and `workflow_dispatch`, its one job `nightly-e2e` needs `pick`, runs on the pick result with the hosted fallback, and its e2e step has no `--grep` or `--grep-invert`
- **proof:** unit

#### Scenario: A failed nightly uploads the report and traces
- **WHEN** `nightly.yml` is read
- **THEN** its e2e step runs with `--reporter=list,html` and a later `actions/upload-artifact` step with `if: failure()` uploads `playwright-report/` and `test-results/`
- **proof:** unit

#### Scenario: A red nightly opens nothing
- **WHEN** `nightly.yml` is read
- **THEN** its workflow-level permission is `contents: read` only, the `pick` job adds `actions: read` for the picker, and no step calls `gh` or an action that opens a pull request or issue
- **proof:** unit

#### Scenario: Nightly ran green once
- **WHEN** `nightly.yml` is dispatched on `main` after the merge
- **THEN** the run finishes green and its e2e step lists the `@nightly` tests as passed
- **proof:** manual (runs on GitHub; `gh workflow run nightly.yml` after the merge, result in the Actions tab)

### Requirement: The tarball is smoke-tested before anything is published
`release.yml` SHALL have a job `smoke` (`needs: build`) on `ubuntu-24.04` that downloads `release-tarball` from the same run, verifies its checksum, unpacks it and runs `scripts/release/smoke.sh <unpacked dir>`. The script SHALL start `node build` in that directory with `PORT=3000`, `HOST=127.0.0.1` and `DATABASE_PATH` set to a file in a fresh temp directory, require `GET http://127.0.0.1:3000/healthz` to answer 200 within 60 seconds, stop the server, and on failure exit non-zero after printing the server's log. The fleet requirement `The tarball is smoke-tested before anything is published` (`app-release`) holds the shared text.

#### Scenario: A booting tarball passes the smoke
- **WHEN** `smoke.sh` runs against an unpacked directory whose server answers `/healthz` with 200
- **THEN** it exits 0 and no server process is left running
- **proof:** unit ("Scenario: A booting tarball passes the smoke" in `scripts/release.test.ts`); manual (one local run against the real `npm run package` output on port 5410, recorded in the unit report)

#### Scenario: A server that never comes up fails the smoke
- **WHEN** the server exits early or never answers `/healthz` with 200
- **THEN** `smoke.sh` exits non-zero within the timeout and the output contains the server's log lines
- **proof:** unit ("Scenario: A server that never comes up fails the smoke" in `scripts/release.test.ts`)

#### Scenario: The smoke defaults to port 3000 and a 60 s timeout
- **WHEN** `smoke.sh` runs without `SMOKE_PORT` and `SMOKE_TIMEOUT`
- **THEN** it starts the server with `PORT=3000` and gives up on `/healthz` after 60 seconds (`SMOKE_PORT` and `SMOKE_TIMEOUT` override both, for tests)
- **proof:** unit ("Scenario: The smoke defaults to port 3000 and a 60 s timeout" in `scripts/release.test.ts`)

#### Scenario: The database path is always explicit
- **WHEN** `smoke.sh` starts the server
- **THEN** `DATABASE_PATH` points into a fresh temp directory
- **proof:** unit ("Scenario: The database path is always explicit" in `scripts/release.test.ts`)

### Requirement: Version 0.3.2
`package.json` and `package-lock.json` SHALL carry version 0.3.2 (a patch bump: the change touches package scripts, tests and docs outside the tarball, no shipped code). After the change is merged, flow's shipper SHALL push tag `v0.3.2` so the release workflow builds, smokes and publishes `creative-archive-0.3.2.tgz` with its sha256.

#### Scenario: Package and lockfile carry 0.3.2
- **WHEN** `package.json` and `package-lock.json` are read
- **THEN** all three versions are "0.3.2"
- **proof:** unit ("Scenario: Package and lockfile carry 0.3.2" in `scripts/workflows.test.ts`; the harness guard "Throw-away tests are gone" keeps `scripts/version.test.ts` absent)

#### Scenario: Release v0.3.2 published
- **WHEN** tag `v0.3.2` is pushed on the merged `main`
- **THEN** the release workflow passes `check-tag`, `build` and `smoke`, a GitHub release v0.3.2 holds `creative-archive-0.3.2.tgz` and its `.sha256`, and `bump` opens the Homelab bump PR
- **proof:** manual (runs on GitHub after the ship-time tag push)

