## MODIFIED Requirements

### Requirement: Search, pick and prefill
For types with a provider, `/add/[type]` SHALL show a search field; typing SHALL be debounced (no request per
keystroke) and show results with cover, title, creator and year. Picking a result SHALL prefill the type's form,
which stays editable; Save SHALL download the cover server-side and store it as WebP in SQLite. A result whose
provider id already exists SHALL show "Already in your archive" linking to the entry instead of being pickable. A
provider error or timeout and an empty result SHALL show a message plus "Add manually" that opens the manual form
with the query as title. A failed cover download SHALL save the entry without image and say "Cover could not be
downloaded".

#### Scenario: Search shows results with cover, title, creator and year
- **WHEN** "Blonde" is typed on `/add/album`
- **THEN** a result shows a cover image, "Blonde", "Frank Ocean" and "2016"
- **proof:** component

#### Scenario: Typing is debounced
- **WHEN** "Blonde" is typed one character at a time with 50 ms between keys on `/add/album`
- **THEN** exactly one request to `/add/album/search` is made, with `q=Blonde`
- **proof:** component

#### Scenario: Picking a result prefills the form
- **WHEN** the "Blonde" result is picked
- **THEN** the form shows title "Blonde", artist "Frank Ocean", year 2016, type Album, 17 tracks, "Add artist" ticked, and every field is editable
- **proof:** component

#### Scenario: Saved cover is stored locally
- **WHEN** the picked "Blonde" is saved
- **THEN** the detail page's cover `src` is `/images/<id>` and that URL answers `image/webp`
- **proof:** unit

#### Scenario: Anime search prefills episodes
- **WHEN** "Frieren" is searched on `/add/anime`, picked and saved
- **THEN** the detail page shows alt title "Sousou no Frieren", 2023 and the progress "0 / 28"
- **proof:** e2e

#### Scenario: Ongoing manga autofill leaves totals empty
- **WHEN** "Vagabond" is searched on `/add/manga`, picked and saved
- **THEN** the form's chapter and volume totals were empty and the detail page shows "0 / ?" for both
- **proof:** component

#### Scenario: Original-script author stays editable
- **WHEN** "Norwegian" is searched on `/add/book` and picked
- **THEN** the authors field shows "村上春樹" and can be changed to "Haruki Murakami" before saving
- **proof:** component

#### Scenario: Existing entry shows Already in your archive
- **WHEN** an album with provider deezer and external id `fake-al-1` is seeded and "Blonde" is searched
- **THEN** that result shows "Already in your archive" linking to the seeded entry and cannot be picked
- **proof:** component

#### Scenario: Provider error offers Add manually with the query
- **WHEN** "error" is searched on `/add/book`
- **THEN** "Search is unavailable right now" and "Add manually" show, and "Add manually" opens the manual form with title "error"
- **proof:** component

#### Scenario: Provider timeout offers Add manually with the query
- **WHEN** "timeout" is searched on `/add/anime`
- **THEN** "Search is unavailable right now" and "Add manually" show, and "Add manually" opens the manual form with title "timeout"
- **proof:** component

#### Scenario: No results offers Add manually with the query
- **WHEN** "zzzz" is searched on `/add/album`
- **THEN** "No results" and "Add manually" show, and "Add manually" opens the manual form with title "zzzz"
- **proof:** component

#### Scenario: Cover download failure saves without cover
- **WHEN** the "Norwegian" result without a cover is picked and saved, and separately the "Broken" book result (cover the fake remote cannot serve) is picked and saved
- **THEN** both entries are saved without an image, the second detail page says "Cover could not be downloaded" and shows the placeholder
- **proof:** e2e

#### Scenario: Server refuses a duplicate provider id on save
- **WHEN** `createEntry` gets an album with the provider id of an existing album
- **THEN** it throws `DuplicateError` carrying the existing id and no second row is stored
- **proof:** unit
