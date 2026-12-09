## MODIFIED Requirements

### Requirement: Worlds per screen
Each app screen SHALL render inside its world: a domain landing page, its lists, the add pages of its types and its entries' detail and edit pages SHALL use the domain's world, carried as `data-world="<domain>"` together with `data-stage="night"` on the app root (the fingerprint's night stage); Home, Collections (the index and every collection, which mix domains) and Settings SHALL use the home world, which sets neither attribute and keeps charcoal and the light stage. The world SHALL select the frame's backdrop inside the fingerprint frame: the world's hero photo from Settings, else the fingerprint's blurred colour field (`data-backdrop="field"`), never a gradient or a bundled photo. On the night stage the hero photo SHALL run as a full-bleed banner under the world's veil, cropped per world (`--photo-x` / `--photo-y`: Music 62 % / 40 %, Animanga 50 % / 45 %, Books 60 % / 40 %, Fashion 60 % / 30 %); from 768 px the banner of a domain, list or entry page SHALL be at least the facts card's width plus the stage overlap tall (`--facts-max` + `--stage-overlap`, growing with 34 vw up to twice `--facts-max`), the type at its foot, and on the phone the photo SHALL show clear for twice `--stage-overlap` above the lead; from 768 to 1099 px the veil's band SHALL end after the bar and the lead SHALL start twice `--stage-overlap` down the head, so a strip of clear photo stays above the title however tall the lead grows (the stage grows with it; Rue, gate 7 re-verify, 2026-11-17); the add and edit forms keep the short head. The veil SHALL be painted as the stage's scrim (`--scrim-text` is the world's veil), not only declared. Without a hero photo a world SHALL show the flat night band, and from 768 px its head SHALL be at least `--facts-max` + `--space-16` tall (growing with 28 vw up to `--facts-max` + `--stage-overlap` + `--space-16`), the type at its foot. Every text in the head SHALL be light on the veil (title, kicker, lede, crumbs, sub-type captions) or sit on its own glass or card, and SHALL hold 4.5:1 (3:1 large) against the night and against the veil over a white pixel; focus rings likewise hold 3:1. Overlays opened in a world (menus, dialogs, sheets, toasts, the selection bar, the rating card) SHALL keep AA against their own surface laid over the night and over the veil. In a world the night also stands in for charcoal in a dark pill's focus halo and in the modal scrim behind dialogs and sheets. The phone's status bar SHALL take the screen's colour: the `theme-color` meta is the world's night on a world screen and the page colour (`--surface-page`) on Home, Collections and Settings, both read from the fingerprint tokens, and it follows client-side navigation. The world switch SHALL be instant (no motion added). Colours SHALL come from the fingerprint roles and the one app accent (heather, confirmed at gate 5); a world's night stands in for charcoal and its glow for the accent on the night. Source: Rue, gate 7, 2026-11-17, direction B; fingerprint 2.1.0.

#### Scenario: Domain pages use their world
- **WHEN** `/music`, `/animanga`, `/books` and `/fashion` are opened
- **THEN** each app root carries `data-world` with its domain and `<html>` carries the app accent
- **proof:** e2e

#### Scenario: Home, collections and settings name no world
- **WHEN** `/`, `/collections` and `/settings` are opened
- **THEN** no app root carries `data-world` or `data-stage`
- **proof:** e2e

#### Scenario: World screens carry their world and the night stage
- **WHEN** each domain page, `/music/albums`, `/fashion/wardrobe`, a book's detail and edit page, a piece's detail page and `/add/anime` are opened
- **THEN** each app root carries its domain's `data-world` and `data-stage="night"`
- **proof:** e2e

#### Scenario: The status bar takes the screen's colour
- **WHEN** `/`, `/collections`, `/settings`, each domain page and a book's page are opened, and Books is reached from Home through the navigation
- **THEN** the head holds one `theme-color` meta: `#E7E2DC` (the page colour) on the light screens and the world's night (Music `#2A191C`, Animanga `#11142B`, Books `#16252A`, Fashion `#29211D`) on the world screens, also after the client-side navigation
- **proof:** e2e

#### Scenario: The status bar colours come from the fingerprint tokens
- **WHEN** the theme colours are read from the vendored `tokens.css`
- **THEN** home is `--surface-page` and each domain its `--world-night`, and a missing token throws
- **proof:** unit

#### Scenario: Status bar on a real phone
- **WHEN** Rue opens Home and a domain page on her phone
- **THEN** the status bar is the page colour on Home and the world's night over the banner
- **proof:** manual (needs a real phone: the browser chrome is not drawn in Playwright)

#### Scenario: Detail pages use their type's domain world
- **WHEN** `/entries/<id>` of a seeded book and `/add/piece` are opened
- **THEN** the app roots carry `data-world="books"` and `data-world="fashion"`
- **proof:** e2e

#### Scenario: A world shows its hero photo in the frame
- **WHEN** a music hero is seeded and `/music/albums` is opened
- **THEN** the frame's stage photo is `/images/<hero id>`
- **proof:** e2e

#### Scenario: A world without a hero photo shows the colour field
- **WHEN** no hero is set and `/` and `/fashion/pieces` are opened
- **THEN** each app root carries `data-backdrop="field"`, no stage photo `<img>` renders, and no request goes to `/images/` or a static photo for the backdrop
- **proof:** e2e

### Requirement: Desktop top bar
In the desktop posture the top bar SHALL show the brand "Creative Archive" (link to `/`), the section links Home, Music, Animanga, Books, Fashion and Collections in that order, and a Settings button (link to `/settings`), styled with fingerprint roles only. From 1024 px to 1280 px and wider every item SHALL sit on one line without overlapping and the page SHALL not scroll horizontally. From 1024 px to 1099 px the bar is one row with the brand mark only (the wordmark stays in the DOM, visually hidden, so the link keeps its name); the wordmark shows from 1100 px. Source: Rue, checkpoint A, 2026-11-16 (replaces the two-row tablet bar).

#### Scenario: Top bar shows brand, six sections and Settings
- **WHEN** `/books` is opened at 1280×800
- **THEN** the top bar holds a link "Creative Archive" to `/`, the links Home, Music, Animanga, Books, Fashion and Collections in that order, a "Settings" link to `/settings`, and no phone bar is visible
- **proof:** e2e

#### Scenario: Top bar looks like the signed-off hi-fi
- **WHEN** Rue opens the running app at 1024 and 1280 px wide
- **THEN** the top bar matches the gate-5 hi-fi of G1
- **proof:** manual (visual judgement by Rue at gate 7)

### Requirement: Phone bar
The dock (fingerprint 2.0.0 `.dock`) SHALL apply below 1024 px (`max-width: 1023px`, tablets included; the top bar starts at 1024 px, the scrolled capsule at 1100 px). It SHALL be a bar at the bottom with the pills Home, Music, Animanga, Books and Fashion plus a separate round "+" button (named "Add") outside the pill group. The current section's pill SHALL be marked (visibly and with `aria-current="page"`); on Collections and Settings the Home pill is marked. Collections and Settings SHALL be reached from Home (its Collections section and its Settings button). The bar SHALL respect the safe-area insets, fit at 320 px with every pill and the "+" at least 44×44 px — below 360 px (viewport width, Rue 2026-11-16) the pills SHALL show icons only with the names kept as accessible names (the label span stays in the markup), from 360 px they SHALL show their labels in full, each tab sized to its label with a 44 px minimum — and never cover content in portrait or landscape. Its inline inset SHALL be `--space-3-5`. While a text field (input, textarea, contenteditable) has focus on a coarse pointer the dock SHALL fade and slide out (`data-hidden` set by `use:hideOnType`, `visibility: hidden` afterwards, instant under reduced motion) and SHALL come back when focus leaves the field; it SHALL stay in the DOM, never be removed. `data-specimen` shows the dock at any width and is used on gallery pages only.

#### Scenario: Phone bar shows five pills and the round add button
- **WHEN** `/` is opened at 390×844
- **THEN** the Main navigation shows the pills Home, Music, Animanga, Books and Fashion in that order and a separate button "Add", and no Collections or Settings pill
- **proof:** e2e

#### Scenario: Current section pill is marked on the phone
- **WHEN** `/animanga/manga`, `/collections` and `/settings` are opened at 390×844
- **THEN** Animanga, Home and Home respectively carry `aria-current="page"`
- **proof:** e2e

#### Scenario: Phone bar hides while a text field has focus
- **WHEN** at 390×844 with a coarse pointer the Title field of `/add/book?manual=1` is focused and then blurred
- **THEN** while focused the dock carries `data-hidden`, is not visible and stays in the DOM, and after blurring it is visible again without `data-hidden`
- **proof:** e2e

#### Scenario: Collections and Settings are reached from Home on the phone
- **WHEN** at 390×844 "All collections" and then the Settings button are activated on `/`
- **THEN** the first lands on `/collections` and the second on `/settings`
- **proof:** e2e

#### Scenario: Safe areas and soft keyboard on a real phone
- **WHEN** Rue uses the app on her phone in portrait and landscape and types into a form
- **THEN** the bar clears the home indicator and notch, and the keyboard never pushes it over the field
- **proof:** manual (real hardware at gate 7)
