# release Specification

## Purpose
TBD - created by archiving change build-creative-archive. Update Purpose after archive.
## Requirements
### Requirement: CI workflow
`.github/workflows/ci.yml` (workflow `ci`) SHALL run on pull requests and pushes to `main` with `contents: read` and
call `.github/workflows/gate.yml` from its job `checks`; the gate's job `build-and-test` SHALL be the check
`checks / build-and-test` (shown as `ci / checks / build-and-test`). It SHALL run on `["self-hosted","homelab-check"]`
for pull requests and on `ubuntu-24.04` for pushes to `main`; a newer run for the same pull request SHALL cancel the one
still running (concurrency group `ci-…`) and push runs SHALL NOT be cancelled. The gate SHALL run `npm ci`, install
Playwright Chromium, run `npm run check`, `npm run package`, `npm run test:unit`, verify the tarball's sha256, run every
e2e test except `@nightly` against the unpacked tarball (`E2E_APP_DIR`), upload `playwright-report/` and `test-results/`
when a step fails, and upload tarball and checksum as the `release-tarball` artifact, building the app exactly once. The
file names `ci.yml`, `gate.yml`, `release.yml` and the artifact name `release-tarball` SHALL stay, so `release.yml` finds
the push run by `--workflow ci.yml` unchanged. `ci.yml` SHALL call
`Rue-Asha/ci/.github/workflows/security-baseline.yml@7b49f3dcf37c61aea3722e68917bc06db507f386 # v1.1.0`. Every `uses:`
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

#### Scenario: Release still finds the push run
- **WHEN** `ci.yml`, `gate.yml` and `release.yml` are read
- **THEN** the concurrency group still starts with `ci-`, the gate's `release-tarball` upload step has no `if:` condition, and `release.yml` still looks the run up with `--workflow ci.yml` and downloads `release-tarball`
- **proof:** unit

#### Scenario: A failed run uploads the report and traces
- **WHEN** `gate.yml` is read
- **THEN** the e2e step asks Playwright for the `list` and `html` reporters, and after it a pinned `actions/upload-artifact` step with `if: failure()` uploads `playwright-report/` and `test-results/`
- **proof:** unit

#### Scenario: A green run uploads no report
- **WHEN** `gate.yml` is read
- **THEN** the report upload step's only condition is `failure()`, so a green run skips it, and no other step uploads `playwright-report/` or `test-results/`
- **proof:** unit

#### Scenario: PR and push runs skip nightly tests
- **WHEN** `gate.yml` is read
- **THEN** its e2e step runs the suite with `--grep-invert @nightly` and no other filter
- **proof:** unit

#### Scenario: CI is green on the change's PR
- **WHEN** the change's pull request is opened on GitHub
- **THEN** the `checks / build-and-test` check and the `security-baseline` jobs pass and a `release-tarball` artifact is uploaded
- **proof:** manual (runs on GitHub; the change's own PR shows the checks green)

#### Scenario: A red CI run has a downloadable trace
- **WHEN** a CI run of this repo goes red in the e2e step
- **THEN** its run page offers the report artifact, and the trace of the failed test opens in the Playwright trace viewer
- **proof:** manual (runs on GitHub; read from the first red run after the change, otherwise from the workflow at Gate 2)

#### Scenario: Push to main runs on a GitHub-hosted runner
- **WHEN** a commit is pushed to `main`
- **THEN** the `build-and-test` job of its run reports the `ubuntu-24.04` runner and uploads `release-tarball`
- **proof:** manual (runs on GitHub after the merge; the run's job page shows the runner)

#### Scenario: Superseded PR run is cancelled
- **WHEN** a second commit is pushed to a pull request branch while its `ci` run is still running
- **THEN** the earlier run ends as cancelled and the new run starts
- **proof:** manual (runs on GitHub; seen when a fixer pushes to the change's PR, otherwise read from the concurrency block)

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
`.github/dependabot.yml` SHALL check `github-actions` and `npm` weekly and ignore semver-major updates of `typescript`
(as in Cooking-Hub).

#### Scenario: Dependabot config covers actions and npm
- **WHEN** `.github/dependabot.yml` is read
- **THEN** it lists both ecosystems with a weekly schedule and the `typescript` major ignore
- **proof:** manual (configuration; read at Gate 2, dependabot runs on GitHub)

### Requirement: Release workflow
`.github/workflows/release.yml` SHALL run on `v*` tags with the jobs `check-tag` (tag equals `v` + `package.json`
version, the `ci` push run on the tagged commit succeeded and its artifact has not expired), `publish` (download
`release-tarball`, verify the checksum, attest build provenance, `gh release create --generate-notes` with the tarball
and `.sha256`, no rebuild) and `bump` (`Rue-Asha/ci/.github/workflows/bump-pin.yml@7b49f3dcf37c61aea3722e68917bc06db507f386 # v1.1.0`
with `app: creative-archive`, `host_vars_path: ansible/inventory/host_vars/creative-archive01/vars.yml`,
`variable: creative_archive_version`, secrets `HOMELAB_BUMP_APP_ID` / `HOMELAB_BUMP_APP_KEY`), mirrored from
Cooking-Hub.

#### Scenario: Tag does not match the version
- **WHEN** a tag `v9.9.9` is pushed while `package.json` says `0.1.0`
- **THEN** the `check-tag` job fails and no release is published
- **proof:** manual (runs on GitHub on a tag push; not exercised by this change, read from the workflow at Gate 2)

#### Scenario: Release publishes the tested tarball
- **WHEN** tag `v0.1.0` is pushed on the merged `main` commit whose `ci` push run is green
- **THEN** the release holds `creative-archive-0.1.0.tgz` and its `.sha256` from that run's `release-tarball` artifact, and the release run contains no gate job
- **proof:** manual (runs on GitHub after the ship-time tag push)

#### Scenario: Bump fails until the deploy change exists
- **WHEN** `v0.1.0` is released before Homelab-Managment has `ansible/inventory/host_vars/creative-archive01/vars.yml`
- **THEN** the `publish` job succeeds and the `bump` job fails, which is accepted until `creative-archive-deploy` lands
- **proof:** manual (runs on GitHub after the ship-time tag push; the run page shows both results)

### Requirement: Release runbook
`docs/release.md` SHALL describe how a release is cut (bump version in the change, merge, tag `v<version>`, artifact
expiry after 90 days) and list every outward step this change needs at ship, in order, each marked ⚠ with its exact
command or setting: create the repo `Rue-Asha/Creative-Archive` and push the bootstrap `main`; register the repo in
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
- **WHEN** `docs/release.md` is read
- **THEN** its ruleset JSON requires the context `checks / build-and-test`, its text names `checks / build-and-test`, and `ci / ci` appears nowhere
- **proof:** unit

### Requirement: Nightly e2e workflow
`.github/workflows/nightly.yml` SHALL run on a cron schedule and on `workflow_dispatch` with `permissions: contents: read`,
on `["self-hosted","homelab-check"]`, in one job `nightly-e2e` that builds the app and runs every e2e test including
`@nightly`. Its actions SHALL be pinned like the other workflows, with `persist-credentials: false` and no cache. A red
nightly SHALL upload `playwright-report/` and `test-results/` (the traces) as an artifact when a step fails, and SHALL only
show in the Actions tab: it opens no pull request or issue.

#### Scenario: Nightly runs every e2e test
- **WHEN** `nightly.yml` is read
- **THEN** it triggers on `schedule` and `workflow_dispatch`, its one job `nightly-e2e` runs on `self-hosted` and `homelab-check`, and its e2e step has no `--grep` or `--grep-invert`
- **proof:** unit

#### Scenario: A failed nightly uploads the report and traces
- **WHEN** `nightly.yml` is read
- **THEN** its e2e step runs with `--reporter=list,html` and a later `actions/upload-artifact` step with `if: failure()` uploads `playwright-report/` and `test-results/`
- **proof:** unit

#### Scenario: A red nightly opens nothing
- **WHEN** `nightly.yml` is read
- **THEN** its only permission is `contents: read` and no step calls `gh` or an action that opens a pull request or issue
- **proof:** unit

#### Scenario: Nightly ran green once
- **WHEN** `nightly.yml` is dispatched on `main` after the merge
- **THEN** the run finishes green and its e2e step lists the `@nightly` tests as passed
- **proof:** manual (runs on GitHub; `gh workflow run nightly.yml` after the merge, result in the Actions tab)

