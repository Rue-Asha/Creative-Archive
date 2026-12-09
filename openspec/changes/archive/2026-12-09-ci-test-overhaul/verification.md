verified-at: f9ca0a4

## Layer 1: proof:full

`npm run proof:full` under the proof lock: exit 0. Unit + component: 97 files, 641 tests passed. e2e: 217 passed (1.1m locally).

```
  ✓  216 [desktop] › e2e/worlds.test.ts:39:1 › Scenario: A world shows its hero photo in the frame (154ms)
  ✓  217 [desktop] › e2e/worlds.test.ts:51:1 › Scenario: A world without a hero photo shows the colour field (183ms)

  217 passed (1.1m)
```

## Layer 2: scenario coverage

279 scenarios: 249 ✓, 0 gap, 30 manual. (Match is by test name in the green output; named proofs use the name in the proof line; unit/component scenarios matched only against unit/component tests and e2e against e2e.) Round 3 adds "A taken port is refused" (`scripts/e2e-server.test.ts`, passed; the sibling test "A foreign server's answer is not taken for the worker's own" also passed).

| Scenario | proof | Evidence |
|---|---|---|
| artist-link / Ensure artist reuses the same Deezer id | unit | `src/lib/server/entries.test.ts` › "Scenario: Ensure artist reuses the same Deezer id" ✓ |
| artist-link / Same name with different Deezer ids stays separate | unit | `src/lib/server/entries.test.ts` › "Scenario: Same name with different Deezer ids stays separate" ✓ |
| artist-link / Autofill creates the artist with status none and photo | unit | `src/routes/(app)/add/[type]/save.server.test.ts` › "Scenario: Autofill creates the artist with status none and photo" ✓ |
| artist-link / Autofill links an existing artist | unit | `src/routes/(app)/add/[type]/save.server.test.ts` › "Scenario: Autofill links an existing artist" ✓ |
| artist-link / Unticking Add artist stores the name only | unit | `src/routes/(app)/add/[type]/save.server.test.ts` › "Scenario: Unticking Add artist stores the name only" ✓ |
| autofill / Search shows results with cover, title, creator and year | component | `src/routes/(app)/add/[type]/search/search.server.test.ts` › "Scenario: Search shows results with cover, title, creator and year" ✓ |
| autofill / Typing is debounced | component | `src/lib/entries/SearchPanel.component.test.ts` › "Scenario: Typing is debounced" ✓ |
| autofill / Picking a result prefills the form | component | `src/routes/(app)/add/[type]/page.component.test.ts` › "Scenario: Picking a result prefills the form" ✓ |
| autofill / Saved cover is stored locally | unit | `src/routes/(app)/add/[type]/save.server.test.ts` › "Scenario: Saved cover is stored locally" ✓ |
| autofill / Anime search prefills episodes | e2e | `e2e/autofill.test.ts` › "Scenario: Anime search prefills episodes" ✓ |
| autofill / Ongoing manga autofill leaves totals empty | component | `src/routes/(app)/add/[type]/save.server.test.ts` › "Scenario: Ongoing manga autofill leaves totals empty" ✓ |
| autofill / Original-script author stays editable | component | `src/routes/(app)/add/[type]/save.server.test.ts` › "Scenario: Original-script author stays editable" ✓ |
| autofill / Existing entry shows Already in your archive | component | `src/routes/(app)/add/[type]/search/search.server.test.ts` › "Scenario: Existing entry shows Already in your archive" ✓ |
| autofill / Provider error offers Add manually with the query | component | `src/routes/(app)/add/[type]/search/search.server.test.ts` › "Scenario: Provider error offers Add manually with the query" ✓ |
| autofill / Provider timeout offers Add manually with the query | component | `src/routes/(app)/add/[type]/search/search.server.test.ts` › "Scenario: Provider timeout offers Add manually with the query" ✓ |
| autofill / No results offers Add manually with the query | component | `src/routes/(app)/add/[type]/search/search.server.test.ts` › "Scenario: No results offers Add manually with the query" ✓ |
| autofill / Cover download failure saves without cover | e2e | `e2e/autofill.test.ts` › "Scenario: Cover download failure saves without cover" ✓ |
| autofill / Server refuses a duplicate provider id on save | unit | `src/lib/server/entries.test.ts` › "Scenario: Server refuses a duplicate provider id on save" ✓ |
| design-system / Missing photo shape is generated | unit | `scripts/synthetic-photo.test.ts` › "Scenario: Missing photo shape is generated" ✓ |
| design-system / Mockup photos stay out of the product | unit | `src/routes/__mockups/redesign/credits.test.ts` › "Scenario: Mockup photos stay out of the product" ✓ |
| design-system / Display and text fonts load from the app | e2e | `e2e/resources.test.ts` › "Scenario: Display and text fonts load from the app" ✓ |
| design-system / Redesign mockups are hidden without the test flag | unit | `src/routes/__mockups/redesign/redesign-guard.test.ts` › "Scenario: Redesign mockups are hidden without the test flag" ✓ |
| design-system / Mockup routes are hidden without the test flag | unit | `src/routes/__mockups/mockups-guard.test.ts` › "Scenario: Mockup routes are hidden without the test flag" ✓ |
| design-system / Rue signs off wireframes and hi-fi | manual (human gate) | manual checklist |
| design-system / Form selects match the filter select | component | `src/lib/entries/form-controls.component.test.ts` › "Scenario: Form selects match the filter select" ✓ |
| design-system / Vendored files match the lock | unit | `scripts/proof-guards.test.ts` › "Scenario: Vendored files match the lock" ✓ |
| design-system / App pages load nothing from other origins | e2e | `e2e/resources.test.ts` › "Scenario: App pages load nothing from other origins" ✓ |
| design-system / Icon files are served | unit | `src/lib/shell/icons.test.ts` › "Scenario: Icon files are served" ✓ |
| design-system / Head carries the icon links | unit | `src/lib/shell/icons.test.ts` › "Scenario: Head carries the icon links" ✓ |
| design-system / Icon reads at small sizes | manual (visual judgement at gate 5) | manual checklist |
| design-system / Every dialog traps focus and returns it | e2e | `e2e/dialogs.test.ts` › "Scenario: Every dialog traps focus and returns it" ✓ |
| design-system / Menus keep the keyboard model | component | `src/lib/components/menu/menu.component.test.ts` › "Scenario: Menus keep the keyboard model" ✓ |
| design-system / Selection bar announces the count | e2e | `e2e/list-select.test.ts` › "Scenario: Selection bar announces the count" ✓ |
| design-system / Toasts are announced without taking focus | component | `src/lib/shell/toast.component.test.ts` › "Scenario: Toasts are announced without taking focus" ✓ |
| design-system / No horizontal page scroll from 320 to 1920 | e2e | `e2e/a11y-floor.test.ts` › "Scenario: No horizontal page scroll from 320 to 1920" ✓ |
| design-system / Reduced motion removes movement | e2e | `e2e/a11y-floor.test.ts` › "Scenario: Reduced motion removes movement" ✓ |
| design-system / WCAG 2.2 AA review passes | manual (review at gate 7) | manual checklist |
| design-system / Core pages do not scroll sideways | e2e | `e2e/layout-smoke.test.ts` › "Scenario: Core pages do not scroll sideways" ✓ |
| design-system / Core pages have no serious accessibility violations | e2e | `e2e/layout-smoke.test.ts` › "Scenario: Core pages have no serious accessibility violations" ✓ |
| design-system / Token guards stay in proof | unit | `scripts/proof-guards.test.ts` › "Scenario: Proof runs the fingerprint guards" ✓ |
| design-system / Reduced motion still reorders at once | e2e | `e2e/collection-reorder.test.ts` › "Scenario: Reduced motion moves instantly" ✓ |
| domain-lists / List shows entries of one type | e2e | `e2e/lists.test.ts` › "Scenario: List shows entries of one type" ✓ |
| domain-lists / Filter media by status | e2e | `e2e/list-filters.test.ts` › "Scenario: Filter media by status" ✓ |
| domain-lists / Filter by tag | e2e | `e2e/list-filters.test.ts` › "Scenario: Filter by tag" ✓ |
| domain-lists / Filter by minimum rating | e2e | `e2e/list-filters.test.ts` › "Scenario: Filter by minimum rating" ✓ |
| domain-lists / Minimum rating offers whole steps | component | `src/routes/(app)/[domain]/[list]/list-states.component.test.ts` › "Scenario: Minimum rating offers whole steps" ✓ |
| domain-lists / Filter brands and shops by kind | e2e | `e2e/list-filters.test.ts` › "Scenario: Filter brands and shops by kind" ✓ |
| domain-lists / Filter pieces by status | e2e | `e2e/list-filters.test.ts` › "Scenario: Filter pieces by status" ✓ |
| domain-lists / Wardrobe lists owned pieces | e2e | `e2e/lists.test.ts` › "Scenario: Wardrobe lists owned pieces" ✓ |
| domain-lists / Sort by title and rating in the list | e2e | `e2e/list-filters.test.ts` › "Scenario: Sort by title and rating in the list" ✓ |
| domain-lists / Filter state survives reload and back | e2e | `e2e/list-filters.test.ts` › "Scenario: Filter state survives reload and back" ✓ |
| domain-lists / Shelves view groups media by status | e2e | `e2e/shelves.test.ts` › "Scenario: Shelves view groups media by status" ✓ |
| domain-lists / Empty list offers Add | e2e | `e2e/lists.test.ts` › "Scenario: Empty list offers Add" ✓ |
| domain-lists / Add shows only when the list has entries | component | `src/routes/(app)/[domain]/[list]/list-states.component.test.ts` › "Scenario: Add shows only when the list has entries" ✓ |
| domain-lists / Filters matching nothing offer reset | e2e | `e2e/list-filters.test.ts` › "Scenario: Filters matching nothing offer reset" ✓ |
| domain-lists / Retired brands list redirects | e2e | `e2e/brands-shops.test.ts` › "Scenario: Retired brands list redirects" ✓ |
| domain-lists / Retired shops list redirects | e2e | `e2e/brands-shops.test.ts` › "Scenario: Retired shops list redirects" ✓ |
| domain-lists / Unknown list answers 404 | e2e | `e2e/lists.test.ts` › "Scenario: Unknown list answers 404" ✓ |
| domain-lists / List query round-trips through the URL | unit | `src/lib/entries/query.test.ts` › "Scenario: List query round-trips through the URL" ✓ |
| domain-pages / Domain page shows its hero photo | e2e | `e2e/domain-pages.test.ts` › "Scenario: Domain page shows its hero photo" ✓ |
| domain-pages / Domain without hero photo shows the colour field | e2e | `e2e/domain-pages.test.ts` › "Scenario: Domain without hero photo shows the colour field" ✓ |
| domain-pages / Sub-type tabs per domain | e2e | `e2e/domain-pages.test.ts` › "Scenario: Sub-type tabs per domain" ✓ |
| domain-pages / Sub-types sit below the title | e2e | `e2e/domain-pages.test.ts` › "Scenario: Sub-types sit below the title" ✓ |
| domain-pages / Sub-type links show their counts | e2e | `e2e/domain-pages.test.ts` › "Scenario: Sub-type links show their counts" ✓ |
| domain-pages / Add offers the domain's types | e2e | `e2e/domain-pages.test.ts` › "Scenario: Add offers the domain's types" ✓ |
| domain-pages / Domain shelves show its entries | e2e | `e2e/domain-pages.test.ts` › "Scenario: Domain shelves show its entries" ✓ |
| domain-pages / Shelf counts name their type or entries | e2e | `e2e/domain-pages.test.ts` › "Scenario: Shelf counts name their type or entries" ✓ |
| domain-pages / In progress shelf on a media domain | component | `src/routes/(app)/[domain]/domain-states.component.test.ts` › "Scenario: In progress shelf on a media domain" ✓ |
| domain-pages / Empty domain keeps sub-types and Add | component | `src/routes/(app)/[domain]/domain-states.component.test.ts` › "Scenario: Empty domain keeps sub-types and Add" ✓ |
| domain-pages / Unknown domain answers 404 | e2e | `e2e/domain-pages.test.ts` › "Scenario: Unknown domain answers 404" ✓ |
| domain-pages / Domain page looks like the signed-off hi-fi | manual (visual judgement by Rue at gate 7) | manual checklist |
| domain-pages / Fashion list config declares the groups | unit | `src/lib/entries/config.test.ts` › "Scenario: Fashion list config declares the groups" ✓ |
| domain-pages / Fashion tabs come in two labelled groups | e2e | `e2e/subtabs.test.ts` › "Scenario: Fashion tabs come in two labelled groups" ✓ |
| domain-pages / Other domains keep a flat tab bar | e2e | `e2e/subtabs.test.ts` › "Scenario: Other domains keep a flat tab bar" ✓ |
| entries / Create an entry of each type | unit | `src/lib/server/entries.test.ts` › "Scenario: Create an entry of each type" ✓ |
| entries / Create a media entry with an initial status | unit | `src/lib/server/entries.test.ts` › "Scenario: Create a media entry with an initial status" ✓ |
| entries / Invalid initial status is rejected | unit | `src/lib/server/entries.test.ts` › "Scenario: Invalid initial status is rejected" ✓ |
| entries / Server rejects a blank title | unit | `src/lib/server/entries.test.ts` › "Scenario: Server rejects a blank title" ✓ |
| entries / Fields of another type are ignored | unit | `src/lib/server/entries.test.ts` › "Scenario: Fields of another type are ignored" ✓ |
| entries / Create an album manually from the form | e2e | `e2e/entry-form.test.ts` › "Scenario: Create an album manually from the form" ✓ |
| entries / Form shows the fields of its type | component | `src/lib/entries/EntryForm.component.test.ts` › "Scenario: Form shows the fields of its type" ✓ |
| entries / Empty title is not saved | unit | `src/routes/(app)/add/[type]/save.server.test.ts` › "Scenario: Empty title is not saved" ✓ |
| entries / Double submit creates one entry | component | `src/lib/entries/EntryForm.component.test.ts` › "Scenario: Double submit creates one entry" ✓ |
| entries / Edit changes are saved | unit | `src/routes/(app)/entries/[id]/edit/edit.server.test.ts` › "Scenario: Edit changes are saved" ✓ |
| entries / Update bumps the updated timestamp | unit | `src/lib/server/entries.test.ts` › "Scenario: Update bumps the updated timestamp" ✓ |
| entries / Detail shows every filled field | e2e | `e2e/detail.test.ts` › "Scenario: Detail shows every filled field" ✓ |
| entries / Long title shows in full on detail | e2e | `e2e/detail.test.ts` › "Scenario: Long title shows in full on detail" ✓ |
| entries / Unknown entry answers 404 | e2e | `e2e/detail.test.ts` › "Scenario: Unknown entry answers 404" ✓ |
| entries / Delete is never the primary action | component | `src/routes/(app)/entries/[id]/entry-states.component.test.ts` › "Scenario: Delete is never the primary action" ✓ |
| entries / Delete is a danger item in the entry menu | component | `src/routes/(app)/entries/[id]/entry-states.component.test.ts` › "Scenario: Delete is a danger item in the entry menu" ✓ |
| entries / Entry without cover shows the placeholder | component | `src/routes/(app)/entries/[id]/entry-states.component.test.ts` › "Scenario: Entry without cover shows the placeholder" ✓ |
| entries / Artist with no works says so | component | `src/routes/(app)/entries/[id]/entry-states.component.test.ts` › "Scenario: Artist with no works says so" ✓ |
| entries / Entry page looks like the signed-off hi-fi | manual (visual judgement by Rue at gate 7) | manual checklist |
| entries / Delete asks first and returns to the list | e2e | `e2e/delete.test.ts` › "Scenario: Delete asks first and returns to the list" ✓ |
| entries / Cancelled delete keeps the entry | component | `src/lib/entries/DeleteEntry.component.test.ts` › "Scenario: Cancelled delete keeps the entry" ✓ |
| entries / Deleted entry leaves every collection | unit | `src/lib/server/entries.test.ts` › "Scenario: Deleted entry leaves every collection" ✓ |
| entries / Valid status prefills the form | unit | `src/routes/(app)/add/[type]/page.server.test.ts` › "Scenario: Valid status prefills the form" ✓ |
| entries / Status prefill reaches the piece form | component | `src/routes/(app)/add/[type]/save.server.test.ts` › "Scenario: Status prefill reaches the piece form" ✓ |
| entries / Status prefill reaches the media form | e2e | `e2e/add-states.test.ts` › "Scenario: Status prefill reaches the media form" ✓ |
| entries / Invalid status is dropped | unit | `src/routes/(app)/add/[type]/page.server.test.ts` › "Scenario: Invalid status is dropped" ✓ |
| entries / Media form saves an initial status | e2e | `e2e/add-states.test.ts` › "Scenario: Media form saves an initial status" ✓ |
| entries / Media form defaults to No status | e2e | `e2e/add-states.test.ts` › "Scenario: Media form defaults to No status" ✓ |
| entries / Catalogue down leads to the manual form | component | `src/routes/(app)/add/[type]/add-states.component.test.ts` › "Scenario: Catalogue down leads to the manual form" ✓ |
| entries / HEIC photo is rejected in the add form | e2e | `e2e/add-states.test.ts` › "Scenario: HEIC photo is rejected in the add form" ✓ |
| entries / Duplicate title and long title are allowed | e2e | `e2e/add-states.test.ts` › "Scenario: Duplicate title and long title are allowed" ✓ |
| entries / Add form looks like the signed-off hi-fi | manual (visual judgement by Rue at gate 7, real phone) | manual checklist |
| entries / Edit opens every type with its values | component | `src/routes/(app)/entries/[id]/edit/edit-states.component.test.ts` › "Scenario: Edit opens every type with its values" ✓ |
| entries / Edited form asks before leaving | component | `src/routes/(app)/entries/[id]/edit/edit-states.component.test.ts` › "Scenario: Edited form asks before leaving" ✓ |
| entries / Contract lists magazines | unit | `scripts/contract.test.ts` › "Scenario: Contract lists magazines" ✓ |
| entries / Existing magazines appear in their list | component | `src/routes/(app)/[domain]/[list]/list-states.component.test.ts` › "Scenario: Existing magazines appear in their list" ✓ |
| harness / Each worker gets its own server and database | e2e | `e2e/harness.test.ts` › "Scenario: Each worker gets its own server and database" ✓ |
| harness / A taken port is refused | unit | `scripts/e2e-server.test.ts` › "Scenario: A taken port is refused" ✓ |
| harness / A replacement worker starts on its own port | unit | `scripts/e2e-server.test.ts` › "Scenario: A replacement worker starts on its own port" ✓ |
| harness / A stale worker database is removed | unit | `scripts/e2e-server.test.ts` › "Scenario: A stale worker database is removed" ✓ |
| harness / Tests wait until the worker's server answers | unit | `scripts/e2e-server.test.ts` › "Scenario: Tests wait until the worker's server answers" ✓ |
| harness / CI runs three workers, local runs two | unit | `scripts/e2e-config.test.ts` › "Scenario: CI runs three workers, local runs two" ✓ |
| harness / Every e2e file uses the worker fixture | unit | `scripts/e2e-config.test.ts` › "Scenario: Every e2e file uses the worker fixture" ✓ |
| harness / Tests without a reset are safe side by side | manual (one-off suite property: the `--workers=3 --repeat-each=3` run is recorded in unit 4's report and read at Gate 2) | manual checklist |
| harness / Untagged tests run on desktop only | unit | `scripts/e2e-tags.test.ts` › "Scenario: Untagged tests run on desktop only" ✓ |
| harness / Phone tests run on the phone only | unit | `scripts/e2e-tags.test.ts` › "Scenario: Phone tests run on the phone only" ✓ |
| harness / Tests tagged both run in both projects | unit | `scripts/e2e-tags.test.ts` › "Scenario: Tests tagged both run in both projects" ✓ |
| harness / A phone-dependent test without a tag fails the guard | unit | `scripts/e2e-tags.test.ts` › "Scenario: A phone-dependent test without a tag fails the guard" ✓ |
| harness / A test tagged phone and both fails the guard | unit | `scripts/e2e-tags.test.ts` › "Scenario: A test tagged phone and both fails the guard" ✓ |
| harness / App is hydrated before tests interact | e2e | `e2e/harness.test.ts` › "Scenario: App is hydrated before tests interact" ✓ |
| harness / Test routes answer 404 without the test flag | unit | `src/routes/__test/test-routes.test.ts` › "Scenario: Test routes answer 404 without the test flag" ✓ |
| harness / Reset empties the archive | unit | `src/routes/__test/test-routes.test.ts` › "Scenario: Reset empties the archive" ✓ |
| harness / Seed returns the ids of what it inserted | unit | `src/routes/__test/test-routes.test.ts` › "Scenario: Seed returns the ids of what it inserted" ✓ |
| harness / Harness declared with merge and tag policy | manual (documentation; checked by reading the file at Gate 2) | manual checklist |
| harness / README documents setup and env vars | manual (documentation; checked by reading the file at Gate 2) | manual checklist |
| harness / CI retries a failing e2e test once | unit | `scripts/e2e-config.test.ts` › "Scenario: CI retries a failing e2e test once" ✓ |
| harness / Local e2e runs do not retry | unit | `scripts/e2e-config.test.ts` › "Scenario: Local e2e runs do not retry" ✓ |
| harness / A test that passes on retry is flaky, not red | unit | `scripts/e2e-config.test.ts` › "Scenario: A test that passes on retry is flaky, not red" ✓ |
| harness / No fixed waits in e2e | unit | `scripts/e2e-config.test.ts` › "Scenario: No fixed waits in e2e" ✓ |
| harness / No wall-clock timing in e2e | unit | `scripts/e2e-config.test.ts` › "Scenario: No wall-clock timing in e2e" ✓ |
| harness / A stray save is caught within an explicit window | e2e | `e2e/collection-popover.test.ts` › "Scenario: Failed save in the popover shows a toast and reverts" ✓ |
| harness / Critical journeys are tagged smoke | unit | `scripts/e2e-tags.test.ts` › "Scenario: Critical journeys are tagged smoke" ✓ |
| harness / A test tagged smoke and nightly fails the guard | unit | `scripts/e2e-tags.test.ts` › "Scenario: A test tagged smoke and nightly fails the guard" ✓ |
| harness / Long matrix tests are tagged nightly | unit | `scripts/e2e-tags.test.ts` › "Scenario: Long matrix tests are tagged nightly" ✓ |
| harness / Throw-away tests are gone | unit | `scripts/e2e-config.test.ts` › "Scenario: Throw-away tests are gone" ✓ |
| harness / Component tests run in Chromium in proof | component | `src/lib/testing/probe.component.test.ts` › "Scenario: Component tests run in Chromium in proof" ✓ |
| harness / A component that imports app modules renders with mocks | component | `src/lib/testing/probe.component.test.ts` › "Scenario: A component that imports app modules renders with mocks" ✓ |
| harness / A Svelte transition completes in a component test | component | `src/lib/testing/probe.component.test.ts` › "Scenario: A Svelte transition completes in a component test" ✓ |
| harness / The component project stays under a minute | manual (timing; read from the proof output at Gate 2) | manual checklist |
| harness / A replaced e2e file is deleted only after its replacement covers it | manual (cross-file evidence; Verify's scenario table and `coverage.md`, read at Gate 2) | manual checklist |
| harness / Journeys stay end to end | manual (suite structure; read from the proof:full list output at Gate 2) | manual checklist |
| harness / Every scenario of the change names a passing test | manual (Verify's Layer 2 table in `verification.md`) | manual checklist |
| harness / Unit and component coverage per file | manual (measurement tool; run once at Gate 2) | manual checklist |
| harness / E2E client coverage comes from a sourcemapped measurement build | manual (needs a full build and e2e run; its output is in `coverage.md`) | manual checklist |
| harness / Raw Chromium coverage maps to source files | unit | `scripts/coverage.test.ts` › "Scenario: Raw Chromium coverage maps to source files" ✓ |
| harness / Coverage diff names lines lost by a replacement | unit | `scripts/coverage.test.ts` › "Scenario: Coverage diff names lines lost by a replacement" ✓ |
| harness / The release build carries no sourcemaps | unit | `scripts/coverage.test.ts` › "Scenario: The release build carries no sourcemaps" ✓ |
| harness / Coverage is not a CI gate | unit | `scripts/coverage.test.ts` › "Scenario: Coverage is not a CI gate" ✓ |
| harness / Server-tier replacements are judged by scenario mapping | manual (cross-file evidence; read at Gate 2) | manual checklist |
| home / Home shows the sections in order | component | `src/routes/(app)/home-states.component.test.ts` › "Scenario: Home shows the sections in order" ✓ |
| home / In progress shelf lists media in progress | e2e | `e2e/home.test.ts` › "Scenario: In progress shelf lists media in progress" ✓ |
| home / In progress cards read their progress with its total | e2e | `e2e/home.test.ts` › "Scenario: In progress cards read their progress with its total" ✓ |
| home / Nothing in progress leaves the section out | component | `src/routes/(app)/home-states.component.test.ts` › "Scenario: Nothing in progress leaves the section out" ✓ |
| home / Recently added shelves per domain | e2e | `e2e/home.test.ts` › "Scenario: Recently added shelves per domain" ✓ |
| home / Collections section shows collages | component | `src/routes/(app)/home-states.component.test.ts` › "Scenario: Collections section shows collages" ✓ |
| home / No collections shows a New collection prompt | component | `src/routes/(app)/home-states.component.test.ts` › "Scenario: No collections shows a New collection prompt" ✓ |
| home / Settings is reached from the Home header | component | `src/routes/(app)/home-states.component.test.ts` › "Scenario: Settings is reached from the Home header" ✓ |
| home / Empty archive shows a welcome per domain | e2e | `e2e/home.test.ts` › "Scenario: Empty archive shows a welcome per domain" ✓ |
| home / Home head offers Add on the desktop only | e2e | `e2e/home-states.test.ts` › "Scenario: Home head offers Add on the desktop only" ✓ |
| home / Home looks like the signed-off hi-fi | manual (visual judgement by Rue at gate 7) | manual checklist |
| images / Entry without image shows a tinted placeholder with initials | component | `src/lib/ui/Card.component.test.ts` › "Scenario: Entry without image shows a tinted placeholder with initials" ✓ |
| layout / Domain pages use their world | e2e | `e2e/worlds.test.ts` › "Scenario: Domain pages use their world" ✓ |
| layout / Home, collections and settings name no world | e2e | `e2e/worlds.test.ts` › "Scenario: Home, collections and settings name no world" ✓ |
| layout / World screens carry their world and the night stage | e2e | `e2e/night-stage.test.ts` › "Scenario: World screens carry their world and the night stage" ✓ |
| layout / The status bar takes the screen's colour | e2e | `e2e/night-stage.test.ts` › "Scenario: The status bar takes the screen's colour" ✓ |
| layout / The status bar colours come from the fingerprint tokens | unit | `src/lib/server/theme.test.ts` › "Scenario: The status bar colours come from the fingerprint tokens" ✓ |
| layout / Status bar on a real phone | manual (needs a real phone: the browser chrome is not drawn in Playwright) | manual checklist |
| layout / Detail pages use their type's domain world | e2e | `e2e/detail.test.ts` › "Scenario: Detail pages use their type's domain world" ✓ |
| layout / A world shows its hero photo in the frame | e2e | `e2e/worlds.test.ts` › "Scenario: A world shows its hero photo in the frame" ✓ |
| layout / A world without a hero photo shows the colour field | e2e | `e2e/worlds.test.ts` › "Scenario: A world without a hero photo shows the colour field" ✓ |
| layout / Top bar shows brand, six sections and Settings | e2e | `e2e/nav.test.ts` › "Scenario: Top bar shows brand, six sections and Settings" ✓ |
| layout / Top bar looks like the signed-off hi-fi | manual (visual judgement by Rue at gate 7) | manual checklist |
| layout / Phone bar shows five pills and the round add button | e2e | `e2e/phone-bar.test.ts` › "Scenario: Phone bar shows five pills and the round add button" ✓ |
| layout / Current section pill is marked on the phone | e2e | `e2e/phone-bar.test.ts` › "Scenario: Current section pill is marked on the phone" ✓ |
| layout / Phone bar hides while a text field has focus | e2e | `e2e/phone-bar.test.ts` › "Scenario: Phone bar hides while a text field has focus" ✓ |
| layout / Collections and Settings are reached from Home on the phone | e2e | `e2e/home-states.test.ts` › "Scenario: Collections and Settings are reached from Home on the phone" ✓ |
| layout / Safe areas and soft keyboard on a real phone | manual (real hardware at gate 7) | manual checklist |
| link-preview / Profile URLs map to handles | unit | `src/lib/entries/handles.test.ts` › "Scenario: Profile URLs map to handles" ✓ |
| link-preview / Unknown platform fills only the website | unit | `src/lib/entries/handles.test.ts` › "Scenario: Unknown platform fills only the website" ✓ |
| link-preview / Post and video URLs give no prefill | unit | `src/lib/entries/handles.test.ts` › "Scenario: Post and video URLs give no prefill" ✓ |
| link-preview / Pasting an Instagram profile fills the handle | component | `src/routes/(app)/add/[type]/handles.component.test.ts` › "Scenario: Pasting an Instagram profile fills the handle" ✓ |
| link-preview / Pasting another site fills the website field | component | `src/routes/(app)/add/[type]/handles.component.test.ts` › "Scenario: Pasting another site fills the website field" ✓ |
| link-preview / A typed handle is not overwritten | component | `src/routes/(app)/add/[type]/handles.component.test.ts` › "Scenario: A typed handle is not overwritten" ✓ |
| link-preview / Pasting a post URL fills no handle | component | `src/routes/(app)/add/[type]/handles.component.test.ts` › "Scenario: Pasting a post URL fills no handle" ✓ |
| link-preview / Pasting a profile on a magazine fills the handle | component | `src/routes/(app)/add/[type]/handles.component.test.ts` › "Scenario: Pasting a profile on a magazine fills the handle" ✓ |
| link-preview / Pasting a magazine's site fills name, image and website | component | `src/routes/(app)/add/[type]/handles.component.test.ts` › "Scenario: Pasting a magazine's site fills name, image and website" ✓ |
| motion / Typed rating draws the confirm line | component | `src/lib/entries/RatingField.component.test.ts` › "Scenario: Typed rating draws the confirm line" ✓ |
| motion / Status changes at once | component | `src/lib/ui/StatusPill.component.test.ts` › "Scenario: Status changes at once" ✓ |
| motion / A closing menu is hidden from assistive tech and takes no input | component | `src/lib/components/menu/menu.component.test.ts` › "Scenario: A closing menu is hidden from assistive tech and takes no input" ✓ |
| motion / The new-collection form takes focus and gives it back | component | `src/routes/(app)/collections/page.component.test.ts` › "Scenario: The new-collection form takes focus and gives it back" ✓ |
| motion / Toast confirms save | e2e | `e2e/entry-edit.test.ts` › "Scenario: Toast confirms save" ✓ |
| motion / Reduced motion toast appears without sliding | e2e | `e2e/entry-edit.test.ts` › "Scenario: Reduced motion toast appears without sliding" ✓ |
| motion / Toast confirms delete | e2e | `e2e/delete.test.ts` › "Scenario: Delete asks first and returns to the list" ✓ |
| motion / Micro-interactions stay calm | manual (motion quality at gate 7) | manual checklist |
| motion / Shelf rows drag-scroll with inertia on desktop | e2e | `e2e/shelves.test.ts` › "Scenario: Shelf rows drag-scroll with inertia on desktop" ✓ |
| motion / Reduced motion drag-scroll stops on release | e2e | `e2e/shelves.test.ts` › "Scenario: Reduced motion drag-scroll stops on release" ✓ |
| motion / Inertia decays to a stop | unit | `src/lib/entries/dragScroll.test.ts` › "Scenario: Inertia decays to a stop" ✓ |
| release / Workflow actions are pinned to commit SHAs | unit | `scripts/workflows.test.ts` › "Scenario: Workflow actions are pinned to commit SHAs" ✓ |
| release / The check is named checks / build-and-test | unit | `scripts/workflows.test.ts` › "Scenario: The check is named checks / build-and-test" ✓ |
| release / Release still finds the push run | unit | `scripts/workflows.test.ts` › "Scenario: Release still finds the push run" ✓ |
| release / A failed run uploads the report and traces | unit | `scripts/workflows.test.ts` › "Scenario: A failed run uploads the report and traces" ✓ |
| release / A green run uploads no report | unit | `scripts/workflows.test.ts` › "Scenario: A green run uploads no report" ✓ |
| release / PR and push runs skip nightly tests | unit | `scripts/workflows.test.ts` › "Scenario: PR and push runs skip nightly tests" ✓ |
| release / CI is green on the change's PR | manual (runs on GitHub; the change's own PR shows the checks green) | manual checklist |
| release / A red CI run has a downloadable trace | manual (runs on GitHub; read from the first red run after the change, otherwise from the workflow at Gate 2) | manual checklist |
| release / Push to main runs on a GitHub-hosted runner | manual (runs on GitHub after the merge; the run's job page shows the runner) | manual checklist |
| release / Superseded PR run is cancelled | manual (runs on GitHub; seen when a fixer pushes to the change's PR, otherwise read from the concurrency block) | manual checklist |
| release / E2E runs against the unpacked tarball | manual (runs on GitHub; read from the change's PR run log) | manual checklist |
| release / PR e2e step is under 400 seconds | manual (post-merge measurement over 5 PRs; read-only `gh run view` timings) | manual checklist |
| release / No ruleset needs changing | manual (read-only API call at Gate 2) | manual checklist |
| release / Runbook lists the outward steps | manual (documentation; checked by reading the file at Gate 2) | manual checklist |
| release / Runbook names the new check | unit | `scripts/workflows.test.ts` › "Scenario: Runbook names the new check" ✓ |
| release / Nightly runs every e2e test | unit | `scripts/workflows.test.ts` › "Scenario: Nightly runs every e2e test" ✓ |
| release / A red nightly opens nothing | unit | `scripts/workflows.test.ts` › "Scenario: A red nightly opens nothing" ✓ |
| release / Nightly ran green once | manual (runs on GitHub; `gh workflow run nightly.yml` after the merge, result in the Actions tab) | manual checklist |
| settings / Upload a hero photo for Home | e2e | `e2e/settings.test.ts` › "Scenario: Upload a hero photo for Home" ✓ |
| settings / Replace a domain hero photo | e2e | `e2e/settings.test.ts` › "Scenario: Replace a domain hero photo" ✓ |
| settings / Remove a hero photo | unit | `src/routes/(app)/settings/settings.server.test.ts` › "Scenario: Remove a hero photo" ✓ |
| settings / Unsupported hero file shows an inline error | component | `src/routes/(app)/settings/settings.server.test.ts` › "Scenario: Unsupported hero file shows an inline error" ✓ |
| settings / Oversize hero file shows an inline error | component | `src/routes/(app)/settings/settings.server.test.ts` › "Scenario: Oversize hero file shows an inline error" ✓ |
| settings / Slots come in world order | component | `src/routes/(app)/settings/page.component.test.ts` › "Scenario: Slots come in world order" ✓ |
| settings / Replace and Remove are equal choices | component | `src/lib/settings/HeroSlot.component.test.ts` › "Scenario: Replace and Remove are equal choices" ✓ |
| settings / Settings explanation matches the contract | unit | `src/routes/(app)/settings/settings.server.test.ts` › "Scenario: Settings explanation matches the contract" ✓ |
| tags / Add a tag with autocomplete | e2e | `e2e/tags.test.ts` › "Scenario: Add a tag with autocomplete" ✓ |
| tags / Typing an existing tag in other case reuses it | unit | `src/routes/(app)/entries/[id]/edit/edit.server.test.ts` › "Scenario: Typing an existing tag in other case reuses it" ✓ |
| tags / Remove a tag | unit | `src/routes/(app)/entries/[id]/edit/edit.server.test.ts` › "Scenario: Remove a tag" ✓ |
| tracking / Changing status stores a dated event | unit | `src/lib/server/tracking.test.ts` › "Scenario: Changing status stores a dated event" ✓ |
| tracking / Setting the same status again stores no event | unit | `src/lib/server/tracking.test.ts` › "Scenario: Setting the same status again stores no event" ✓ |
| tracking / New entry with a status stores its first event | unit | `src/lib/server/entries.test.ts` › "Scenario: New entry with a status stores its first event" ✓ |
| tracking / Status none is allowed | unit | `src/lib/server/tracking.test.ts` › "Scenario: Status none is allowed" ✓ |
| tracking / Invalid status for a type is rejected | unit | `src/lib/server/tracking.test.ts` › "Scenario: Invalid status for a type is rejected" ✓ |
| tracking / Status labels follow the domain | component | `src/routes/(app)/entries/[id]/controls.component.test.ts` › "Scenario: Status labels follow the domain" ✓ |
| tracking / Set status from the detail page | component | `src/routes/(app)/entries/[id]/controls.component.test.ts` › "Scenario: Set status from the detail page" ✓ |
| tracking / Set a piece status from the detail page | component | `src/routes/(app)/entries/[id]/controls.component.test.ts` › "Scenario: Set a piece status from the detail page" ✓ |
| tracking / Fashion entries without status or rating show no controls | e2e | `e2e/detail.test.ts` › "Scenario: Fashion entries without status or rating show no controls" ✓ |
| tracking / Step episodes with plus and minus | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Step episodes with plus and minus" ✓ |
| tracking / Type progress directly | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Type progress directly" ✓ |
| tracking / Progress value is not editable text until activated | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Progress value is not editable text until activated" ✓ |
| tracking / Clicking the value enters edit mode with the value selected | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Clicking the value enters edit mode with the value selected" ✓ |
| tracking / Keyboard enters edit mode | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Keyboard enters edit mode" ✓ |
| tracking / Leaving the input saves the edit | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Leaving the input saves the edit" ✓ |
| tracking / Escape cancels editing | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Escape cancels editing" ✓ |
| tracking / Invalid input reverts without saving | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Invalid input reverts without saving" ✓ |
| tracking / Typed progress is parsed strictly | unit | `src/lib/entries/progress.test.ts` › "Scenario: Typed progress is parsed strictly" ✓ |
| tracking / Progress value is named for screen readers | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Progress value is named for screen readers" ✓ |
| tracking / Numeric keyboard opens only in edit mode | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Numeric keyboard opens only in edit mode" ✓ |
| tracking / Activating the value on a card stays on the list | component | `src/lib/entries/EntryCard.component.test.ts` › "Scenario: Activating the value on a card stays on the list" ✓ |
| tracking / Progress control fits a phone shelf card | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Progress control fits a phone shelf card" ✓ |
| tracking / Desktop cards show the total | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Desktop cards show the total" ✓ |
| tracking / Progress cannot go below zero | unit | `src/lib/server/tracking.test.ts` › "Scenario: Progress cannot go below zero" ✓ |
| tracking / Progress cannot exceed a known total | unit | `src/lib/server/tracking.test.ts` › "Scenario: Progress cannot exceed a known total" ✓ |
| tracking / Unknown total has no upper bound | unit | `src/lib/server/tracking.test.ts` › "Scenario: Unknown total has no upper bound" ✓ |
| tracking / Ongoing manga shows n / ? | component | `src/lib/ui/ProgressControl.component.test.ts` › "Scenario: Ongoing manga shows n / ?" ✓ |
| tracking / Reaching the total offers Mark as watched | component | `src/routes/(app)/entries/[id]/controls.component.test.ts` › "Scenario: Reaching the total offers Mark as watched" ✓ |
| tracking / Reaching the chapter total offers Mark as read | component | `src/routes/(app)/entries/[id]/controls.component.test.ts` › "Scenario: Reaching the chapter total offers Mark as read" ✓ |
| tracking / Progress moves want to in progress | unit | `src/lib/server/tracking.test.ts` › "Scenario: Progress moves want to in progress" ✓ |
| tracking / Progress leaves other statuses alone | unit | `src/lib/server/tracking.test.ts` › "Scenario: Progress leaves other statuses alone" ✓ |
| tracking / Manga tracks chapters and volumes separately | unit | `src/lib/server/tracking.test.ts` › "Scenario: Manga tracks chapters and volumes separately" ✓ |
| tracking / Progress on the card | component | `src/lib/entries/EntryCard.component.test.ts` › "Scenario: Progress on the card" ✓ |
| tracking / Failed save on the detail page shows a toast and reverts | component | `src/routes/(app)/entries/[id]/controls.component.test.ts` › "Scenario: Failed save on the detail page shows a toast and reverts" ✓ |
| tracking / Failed save on the card shows a toast and reverts | component | `src/lib/entries/EntryCard.component.test.ts` › "Scenario: Failed save on the card shows a toast and reverts" ✓ |
| tracking / Rating accepts 0 to 10 with two decimals | unit | `src/lib/server/tracking.test.ts` › "Scenario: Rating accepts 0 to 10 with two decimals" ✓ |
| tracking / Create and update accept the full rating range | unit | `src/lib/server/entries.test.ts` › "Scenario: Create and update accept the full rating range" ✓ |
| tracking / Rating is stored in whole hundredths | unit | `src/lib/server/tracking.test.ts` › "Scenario: Rating is stored in whole hundredths" ✓ |
| tracking / Migration converts star ratings | unit | `src/lib/server/migrate-0004.test.ts` › "Scenario: Migration converts star ratings" ✓ |
| tracking / Clearing keeps 0 distinct from unrated | unit | `src/lib/server/tracking.test.ts` › "Scenario: Clearing keeps 0 distinct from unrated" ✓ |
| tracking / Type a rating with two decimals | component | `src/lib/entries/RatingField.component.test.ts` › "Scenario: Type a rating with two decimals" ✓ |
| tracking / Steps and arrow keys change the rating | component | `src/lib/entries/RatingField.component.test.ts` › "Scenario: Steps and arrow keys change the rating" ✓ |
| tracking / Step buttons stop at the ends | component | `src/lib/entries/RatingField.component.test.ts` › "Scenario: Step buttons stop at the ends" ✓ |
| tracking / Too many decimals are rejected inline | component | `src/lib/entries/RatingField.component.test.ts` › "Scenario: Too many decimals are rejected inline" ✓ |
| tracking / Clear the rating | component | `src/lib/entries/RatingField.component.test.ts` › "Scenario: Clear the rating" ✓ |
| tracking / Zero is a rating | component | `src/lib/entries/RatingField.component.test.ts` › "Scenario: Zero is a rating" ✓ |
| tracking / Rated entries show their rating on cards | component | `src/lib/ui/Card.component.test.ts` › "Scenario: Rated entries show their rating on cards" ✓ |
| tracking / Unrated entries show no rating on cards | component | `src/lib/ui/Card.component.test.ts` › "Scenario: Unrated entries show no rating on cards" ✓ |
| tracking / No star adapter is left | unit | `src/lib/no-adapters.test.ts` › "Scenario: No star adapter is left" ✓ |

## Manual checklist (Rue)

- The 30 `manual (...)` rows above (visual / gate judgements), start from `npm run dev` or `npm run build && npm run preview`.
- After merge: CI e2e step median over 5 PRs ≤ 400 s (today 821 s), whole-run p90 ≤ 20 min (today 47).
- After merge: PR runs show the check `checks / build-and-test`.
- After merge: `nightly.yml` run green once via `workflow_dispatch`.
- After merge: a red CI run really offers the `playwright-report`/`test-results` artifact (only unit-tested on the YAML).
- Ruleset: switch the required check to `checks / build-and-test` (Rue approves, no `gh api` in this change); `release.yml` lookup on a push with a tag still finds the `ci` run.

## Done criteria (proposal.md)

- ✓ retries 1 and traces in CI: `playwright.config.ts` `retries: CI ? 1 : 0`, `trace: 'retain-on-failure'`; `gate.yml` uploads `playwright-report/` and `test-results/` with `if: failure()`. Artifact on a real red run: post-merge.
- ✓ (config) check name: `ci.yml` caller job `checks`, `gate.yml` job `build-and-test`. CI median ≤ 400 s over 5 PRs: post-merge. Local before/after now recorded in `coverage.md` "Run time, before and after": CI e2e 821 s before; U4 local 212/122/95 s for 381 tests at 1/2/3 workers; after 217 tests in 1.1 m (this run) and earlier 1.7 m.
- ✓ `rg 'waitForTimeout|networkidle' e2e` no hits; removed files (`redesign-shots`, `test-routes` e2e, `smoke`, `wire-screens.test.ts`, `scripts/version.test.ts`) per round 1, unchanged.
- ✓ tag guard: `scripts/e2e-tags.test.ts` project-routing tests passed in this run.
- ✓ coverage: `npm run coverage` and `coverage:e2e` documented; `coverage.md` has U7, U8, U9 rows and a U10 section (no measurement possible, verdict rests on the scenario mapping, behaviour clauses re-proved by component tests); U2's deleted files are noted as having no coverage ledger. Caveat: U10 and U2 have no numeric before/after.
- manual: nightly dispatch green (post-merge).
- ✓ `openspec validate ci-test-overhaul --strict`: valid (re-run on this tip).
- ✓ `docs/release.md` and the release spec name `checks / build-and-test`; `release.yml` untouched. Real-release check: post-merge.

## Diffstat

```
 src/routes/__test/test-routes.test.ts              |  23 +-
 vite.config.ts                                     |  41 +-
 154 files changed, 7820 insertions(+), 4218 deletions(-)
```

## Screenshots

None.

## Review

Three rounds, fresh-context reviewer each time (rounds 2 and 3 on the fix commits only).

Round 1 (15 findings + 3 verifier items), all resolved in 26b5202:
- Worker fixture accepted a foreign server on its port → port-free check before start; child liveness check; test "A taken port is refused".
- `data/` check compared absence only → listing comparison; `home-states` blocks image `src`.
- Layout smoke missed `overflow: clip` overflow → shared `pastViewport` helper (smoke and nightly); mutation fails.
- Weaker replacements for rating clear/zero, `artistImageUrl` post, closing-menu inert, new-collection focus, `view-transition-name`, `ul.kicker`, Replace/Remove focus, brands-shops Add link, container-width visibility, cancel-delete submit, provider error messages → tests added or restored; each checked with a mutation.
- Tag guard now sees named arrays and lists with `--grep-invert @nightly`; axe adds wcag21aa/wcag22aa (no violations, no exclusions).
- Docs/deltas aligned (README, functional-contract, domain-pages, images, tracking). Coverage before/after and U10 rows recorded.
- Not done (lower priority, listed): `toast.component` calls `toast()` directly; `domain-states` circular shelf; `SearchPanel` debounce typing delay.

Round 2 (4 findings + 1 low), all resolved in f9ca0a4:
- Data check snapshot now taken before the worker server boots (names only).
- Fixture requires its own child's "Listening on"; README port rule corrected; test "A foreign server's answer is not taken for the worker's own".
- `.type-label` exclusion limited to 320 px on the Entry and Anime entry screens; follow-up recorded in tasks.md (`## Follow-ups`). Known app defect, app code is a non-goal.
- Scenario "A taken port is refused" added to the harness delta.
- `exited` also checks `signalCode`.

Round 3: no new findings; verified at f9ca0a4.
