# Coverage report: replaced e2e files

Merged from the `## Coverage` sections of `ledger/U7.md`, `U8.md` and `U9.md` (S9). Client coverage only; server-side
code is judged by scenario mapping (design.md → R5), which each ledger's Scenarios table holds.

Measured: baseline = `npm run coverage:e2e -- e2e/<file>` on the unchanged file (desktop and phone). "Lost alone" = lines the
baseline covers that the replacement tests do not (`node scripts/coverage-diff.mjs`). "Lost after union" = lines the
baseline covers that neither the replacement tests (`npm run coverage`, all unit and component tests) nor the rest of the
e2e suite (`npm run coverage:e2e`, all 244 remaining desktop tests, run on the merged tree of U1–U9) cover.
The union run is the one U8 asked unit 11 to repeat; U9's baselines were not kept, so its rows show the ledger figures.

## U7: tracking controls

| replaced e2e file | e2e lines covered | lost alone | lost after union (merged tree) | verdict |
|---|---|---|---|---|
| `rating` (trimmed to 1 server-action test) | 1275 | 565 | 18, all function headers and closing braces (`RatingField`, `rating-input`, `derive`, entry page) | no moved behaviour lost |
| `progress` (trimmed to wiring test + 1 server-action test) | 985 | 307 | 16, all headers and braces (`ProgressControl`, `progress.ts`, entry page) | no moved behaviour lost |
| `status` (trimmed to 1 server-action test) | 969 | 301 | 6, all headers and braces (`StatusPill`, entry page) | no moved behaviour lost |
| `cards` (trimmed to 2 tests) | 1417 | 697 | 4, all headers and braces (`EntryCard`, `progress.ts`) | no moved behaviour lost |
| `placeholders` (deleted) | 1050 | 587 | 0 | no loss |

## U8: states and form controls

| replaced e2e file | e2e lines covered | lost alone | lost after union (merged tree) | verdict |
|---|---|---|---|---|
| `form-controls` (deleted) | 1017 | 472 | 4 (`TagInput` lines 36, 41, 43, 51: header and braces) | covered by `form-controls.component.test.ts`; 3 tests removed as CSS/geometry |
| `icons` (deleted) | 691 | 691 | 0 | unit test on static files; rest of suite covers the lines |
| `handles` (deleted) | 988 | 328 | 0 | `handles.component.test.ts` |
| `dialogs` (trimmed to "Every dialog traps focus and returns it") | 1722 | 1227 | 0 | `menu`/`toast` component tests + kept test |
| `add-states` (trimmed to five tests) | 1342 | 662 | 0 | `add-states.component.test.ts`; `title` query param by `save.server.test.ts` "hands the typed query to the manual form as the title" |
| `edit-states` (deleted) | 928 | 296 | 0 | `edit-states.component.test.ts`; `valuesOf` by `edit.server.test.ts` "the edit form opens with every stored field" |
| `entry-states` (deleted) | 970 | 347 | 0 | `entry-states.component.test.ts` |
| `list-states` (deleted) | 1024 | 298 | 0 | `list-states.component.test.ts`; server side `entries-list.test.ts` |
| `home-states` (trimmed to two tests) | 1254 | 619 | 0 | `home-states.component.test.ts` + kept tests |
| `domain-states` (deleted) | 925 | 319 | 0 | `domain-states.component.test.ts`; server side `home.test.ts` |

## U9: server load, form action and unit tier (ledger figures; no union rerun, baselines not kept)

| replaced e2e file | e2e lines covered | lost alone | verdict |
|---|---|---|---|
| `autofill` (7 of 9 moved) | 1401 | 586: shell, detail page; `SearchPanel` 13 and `EntryForm` 6 declarations/braces | no loss; scenario mapping in `ledger/U9.md` |
| `autofill-errors` (deleted) | 1031 | 316: shell; `SearchPanel` 11 declarations | no loss |
| `artist-autofill` (deleted, to unit) | 1339 | 563: shell, detail page | server side by scenario mapping; no loss |
| `entry-form` (9 of 10 moved) | 1270 | 534: shell, detail page; `EntryForm` 5 declarations | no loss |
| `entry-edit` (7 of 9 moved) | 1272 | 537: same set | no loss |
| `delete` (5 of 7 moved) | 1107 | 647: list page, menu, shell; `DeleteEntry` 2 declarations | no loss |
| `tags` (6 of 7 moved) | 1016 | 312; `TagInput` 10 header and brace lines | no loss |
| `settings` (8 of 10 moved or removed) | 707 | 262; `HeroSlot` 6 declarations, settings page 2 | no loss |

## U10: layout, CSS and motion e2e (no coverage measurement)

U10 deleted `type-scale`, `nav-fit`, `overlay-motion` and `fingerprint`, and trimmed `phone-bar`, `night-stage`, `subtabs`
and `a11y-floor`. No `coverage:e2e` baseline was taken for these files before the cut and none can be taken now without
the old files, so there is no "lost alone" or "lost after union" figure. The verdict rests on the scenario mapping in
`ledger/U10.md` instead: every removed test read computed styles, bounding boxes, pixels or recorded animations, so the
client lines it executed were page loads that the kept tests (`journey`, `night-stage`, `nav`, `layout-smoke`) execute
too. The behaviour clauses that were inside removed tests were re-proved: closing menu `aria-hidden` and inert
(`menu.component.test.ts`), new-collection form focus (`collections/page.component.test.ts`), the `view-transition-name`
and `ul.kicker` assertions (restored in `transitions` and `subtabs`), and the past-viewport scan (now in the smoke).

## Other units

- U2 deleted `redesign-shots`, `test-routes`, `smoke` (replaced by `e2e/harness.test.ts`, `src/routes/__test/test-routes.test.ts`); no coverage ledger was written for them.
- U10 (layout, CSS and motion files cut to `layout-smoke`; `ledger/U10.md`): rows pending, merged after U10 lands.

## Totals (U7 + U8, merged tree)

15 e2e files measured; baseline lines covered per file as above; lines lost after union: 48 in total (rating 18, progress 16,
status 6, cards 4, form-controls 4), every one a function header or closing brace that the e2e sourcemap counts and V8 statements
do not; 0 statement bodies lost. U9: 8 files, no statement body lost per ledger.

## Run time, before and after

CI (from the proposal, homelab runner, before the change): e2e step 821 s, PR median 15.6 min, p90 47 min.

Local e2e, one run of the same 381 tests with one server per worker (U4's report), by worker count:

| workers | wall time |
|---|---|
| 1 | 212 s |
| 2 | 122 s |
| 3 | 95 s |

After the cuts: the suite holds 217 e2e tests (desktop and phone projects together), 1.7 min at 2 workers, and
`npm run proof:full` (proof plus e2e) takes 140 s. The CI figures after merge are the proposal's post-merge check
(e2e step median ≤ 400 s over 5 PRs) and are not available yet.
