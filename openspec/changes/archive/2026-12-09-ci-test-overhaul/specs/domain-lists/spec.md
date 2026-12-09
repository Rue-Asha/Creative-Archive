## MODIFIED Requirements

### Requirement: Domain list pages
Each type SHALL have a list at `/[domain]/[slug]` (Brands and shops share one list at `/fashion/brands-shops`; Wardrobe at `/fashion/wardrobe` lists pieces with status owned; Magazines at `/fashion/magazines`) showing its entries in the domain's world, with a toolbar named "Filters": status (media, labelled per domain; pieces: Wishlist, Owned, Gone), Kind (brands and shops: Brand, Shop, Site, with one "All" choice clearing status and kind), tag (only when an entry of the list has a tag), minimum rating (media: "Any rating", "9 and up", "8 and up", "7 and up", "6 and up", "5 and up"; the URL accepts any value from 0 to 10 with up to two decimals) and sort by Recently added, Rating (media) and Title. Media lists SHALL also offer a View choice (Grid, Shelves); Shelves SHALL group the entries by status in the order In progress, Want, Done, Dropped, No status, one shelf per status with entries. Filter, sort and view state SHALL live in the URL query, so reload and Back restore it. "Add" SHALL show only when the list has entries (Wardrobe → `/add/piece?status=owned`, Brands & shops → `/add/brand`). With no entries the list SHALL show an empty state with "Add" and no filters; with filters that match nothing it SHALL show "Nothing matches" and "Reset filters". Long titles in any script SHALL be shortened in the list without overflowing, and 500 entries SHALL stay usable without pagination.

#### Scenario: List shows entries of one type
- **WHEN** two albums and one song are seeded and `/music/albums` is opened
- **THEN** exactly the two album cards show, newest first
- **proof:** e2e

#### Scenario: Filter media by status
- **WHEN** the status filter "Listened" is chosen on `/music/albums`
- **THEN** only albums with status done show and the URL contains `status=done`
- **proof:** e2e

#### Scenario: Filter by tag
- **WHEN** the tag filter "Summer" is chosen on `/books/books`
- **THEN** only books tagged "Summer" show and the URL contains the tag
- **proof:** e2e

#### Scenario: Filter by minimum rating
- **WHEN** `/animanga/anime?rating=8` is opened with anime rated 7.5, 8 and 9.25
- **THEN** only the anime rated 8 and 9.25 show
- **proof:** e2e

#### Scenario: Minimum rating offers whole steps
- **WHEN** the Minimum rating control of `/music/albums` is opened and "8 and up" is chosen with albums rated 7.99, 8 and 9.5
- **THEN** its options read exactly "Any rating", "9 and up", "8 and up", "7 and up", "6 and up", "5 and up", the URL carries `rating=8`, and the albums rated 8 and 9.5 show
- **proof:** component

#### Scenario: Filter brands and shops by kind
- **WHEN** kind "Site" is chosen on `/fashion/brands-shops`
- **THEN** only entries with kind site show and the URL contains `kind=site`
- **proof:** e2e

#### Scenario: Filter pieces by status
- **WHEN** status "Wishlist" is chosen on `/fashion/pieces`
- **THEN** only wishlist pieces show
- **proof:** e2e

#### Scenario: Wardrobe lists owned pieces
- **WHEN** an owned, a wishlist and a gone piece are seeded and `/fashion/wardrobe` is opened
- **THEN** only the owned piece shows, there is no status filter, and "Add" links to `/add/piece?status=owned`
- **proof:** e2e

#### Scenario: Sort by title and rating in the list
- **WHEN** sort "Title" and then "Rating" is chosen on `/music/albums` with the three albums of the unit scenario
- **THEN** the cards follow the same orders as `listEntries`, and the URL carries `sort=`
- **proof:** e2e

#### Scenario: Filter state survives reload and back
- **WHEN** status and sort are chosen, the page reloaded, then another filter chosen and Back pressed
- **THEN** after reload the same filters and order show, and after Back the earlier filter set shows
- **proof:** e2e

#### Scenario: Shelves view groups media by status
- **WHEN** the shelves view is chosen on `/animanga/manga` with manga in want, progress, done and none
- **THEN** shelves "Reading", "Want to read", "Read" and "No status" show in that order, statuses without entries have no shelf, and the View choice "Shelves" is pressed
- **proof:** e2e

#### Scenario: Empty list offers Add
- **WHEN** `/fashion/looks` is opened with no looks
- **THEN** an empty state "No looks yet" with an "Add" link to `/add/look` shows and the "Filters" toolbar is absent
- **proof:** e2e

#### Scenario: Add shows only when the list has entries
- **WHEN** `/fashion/magazines` is opened with one magazine and `/fashion/brands-shops` with one shop
- **THEN** each shows one "Add" (to `/add/magazine` and `/add/brand`) outside the empty state
- **proof:** component

#### Scenario: Filters matching nothing offer reset
- **WHEN** minimum rating "9 and up" is chosen on a list where nothing is rated 9 or more
- **THEN** "Nothing matches" shows, and "Reset filters" restores the full list and clears the URL query
- **proof:** e2e

#### Scenario: Retired brands list redirects
- **WHEN** `/fashion/brands?tag=3&sort=title` is requested
- **THEN** the response is a 308 to `/fashion/brands-shops?tag=3&sort=title&kind=brand`
- **proof:** e2e

#### Scenario: Retired shops list redirects
- **WHEN** `/fashion/shops?sort=title` is requested
- **THEN** the response is a 308 to `/fashion/brands-shops?sort=title` with no kind added
- **proof:** e2e

#### Scenario: Unknown list answers 404
- **WHEN** `/music/podcasts` is opened
- **THEN** the response status is 404
- **proof:** e2e

#### Scenario: List query round-trips through the URL
- **WHEN** `toSearchParams` and `fromSearchParams` convert `{ status: 'done', tag: 3, minRating: 8.75, sort: 'title' }` and an empty query
- **THEN** both round-trip unchanged, the empty query gives an empty search string, and invalid values are dropped
- **proof:** unit
