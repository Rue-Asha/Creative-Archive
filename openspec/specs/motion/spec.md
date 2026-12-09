# motion Specification

## Purpose
TBD - created by archiving change build-creative-archive. Update Purpose after archive.
## Requirements
### Requirement: Page transitions
In-app navigation SHALL change pages without a View Transition: no cover morph between a card and its entry page and no crossfade, because the fingerprint moves only through its four motion hooks (press, pill glide, the cards settling on a full page load only, the rating confirm line). Going back (history back) SHALL restore the horizontal scroll position of the shelf rows on the page it returns to. Navigation SHALL work the same with and without `document.startViewTransition`.

#### Scenario: Navigation starts no view transition
- **WHEN** with `document.startViewTransition` spied the Main navigation moves from Home to Music, a card on `/music` is activated and the browser goes back
- **THEN** `startViewTransition` is never called, each page shows its content, and no element carries a `view-transition-name`
- **proof:** e2e

#### Scenario: Back restores the shelf scroll position
- **WHEN** a shelf row with 12 cards is scrolled so that its 8th card is in view, that card is activated and the browser goes back
- **THEN** the row's `scrollLeft` after the back navigation is within 2 px of its value before the click and the 8th card is in view
- **proof:** e2e

#### Scenario: Browser without View Transitions navigates plainly
- **WHEN** `document.startViewTransition` is deleted before the app loads and the Main navigation moves from Home to Books
- **THEN** Books shows, the URL is `/books` and no page error is raised
- **proof:** e2e

### Requirement: Micro-interactions
A committed typed rating that differs from the saved one SHALL draw the fingerprint's confirm line under the figure (`data-confirm-line`); the round step buttons, arrow keys and Escape SHALL save without it. A status change SHALL show the new status at once. Menus, popovers, sheets and dialogs SHALL open and close with a short soft motion (Rue, gate 7, reversing the fingerprint's "menus instant"): opacity plus the press scale (`--press-scale`) out of the trigger's corner for a menu (its bottom corner when the menu opens above its trigger), opacity plus a small rise (`--settle-rise`) for the phone's bottom sheet, opacity plus the press scale from the centre for a centred dialog, each `--motion-quick` long on `--ease-out`; a closing menu SHALL be `aria-hidden` and inert while it fades. Under reduced motion they SHALL open and close at once. Something Rue creates in place SHALL rise into its list (a new collection card on the collections index, a new collection chip on the entry page, a tag chip or tag suggestion that appears in the add and edit form: opacity, `--settle-rise` and the press scale over `--motion-glide`; what a page shows on arrival, including another entry's chips after a navigation between entries, SHALL NOT rise), and its siblings SHALL glide to their new places (FLIP through `transform`); a panel that opens in place (the "New collection" form) SHALL only fade in and out over `--motion-quick`, and the cards below it SHALL glide to their new place as it comes and goes, never jump; a collection's rows SHALL glide after a move made with the pointer, while a move made from the keyboard jumps. Under reduced motion all of these SHALL be instant. Saving and deleting SHALL show a toast ("Saved", "Deleted") that hides itself after about 3 s. Under reduced motion the confirm line SHALL only fade in and out, and the toast SHALL still appear, without sliding.

#### Scenario: Typed rating draws the confirm line
- **WHEN** 8.75 is typed into the rating field on a detail page and committed with Enter, then "Rating: one more" is activated
- **THEN** after the Enter an animation runs on the field's confirm line and the rating reads 8.75; after the step button the rating reads 9 and no new confirm-line animation starts
- **proof:** component

#### Scenario: Status changes at once
- **WHEN** the status is changed on a detail page through the status menu
- **THEN** no animation runs on the status control and the new status shows at once
- **proof:** component

#### Scenario: A closing menu is hidden from assistive tech and takes no input
- **WHEN** a menu is opened and closed with Escape
- **THEN** while open it is neither `aria-hidden` nor inert; once closing it is `aria-hidden="true"` and inert, and focus is back on its trigger
- **proof:** component

#### Scenario: The new-collection form takes focus and gives it back
- **WHEN** "New collection" is chosen on the collections index and the form is then cancelled
- **THEN** the Name field has focus while the form is open, and "New collection" has focus again once the form is gone
- **proof:** component

#### Scenario: Toast confirms save
- **WHEN** an entry is saved from the form
- **THEN** a `role="status"` toast with "Saved" appears after landing on `/entries/<id>` and is gone after 4 s
- **proof:** e2e

#### Scenario: Reduced motion toast appears without sliding
- **WHEN** reduced motion is on and an entry is saved
- **THEN** the "Saved" toast is visible with no running animation
- **proof:** e2e

#### Scenario: Toast confirms delete
- **WHEN** an entry is deleted and the confirm accepted
- **THEN** the list page shows a `role="status"` toast with "Deleted"
- **proof:** e2e ("Scenario: Delete asks first and returns to the list")

#### Scenario: Micro-interactions stay calm
- **WHEN** Rue rates, changes a status, and saves
- **THEN** the confirm line and the toast confirm the change without noise, the status shows at once and the menus open and close softly
- **proof:** manual (motion quality at gate 7)

### Requirement: Shelf drag-scroll and card hover
Shelf rows SHALL drag-scroll with the mouse and keep gliding after release. Cards SHALL NOT move on hover: hover changes colour only (fingerprint motion), and no card lifts or tilts at any width. Pressing a card SHALL press it in to the fingerprint's press scale (`data-press`, 0.97; Rue, gate 7) and nothing else; a control inside the card presses on its own, and the cards of a shelf being dragged stay still. Under reduced motion drag-scroll SHALL stop on release and a pressed card SHALL stay still.

#### Scenario: Shelf rows drag-scroll with inertia on desktop
- **WHEN** a shelf with 20 cards is dragged left with the mouse and released quickly on desktop
- **THEN** its `scrollLeft` keeps increasing for a moment after `mouseup`
- **proof:** e2e

#### Scenario: Reduced motion drag-scroll stops on release
- **WHEN** reduced motion is on and the same drag is released
- **THEN** `scrollLeft` does not change after `mouseup`
- **proof:** e2e

#### Scenario: Inertia decays to a stop
- **WHEN** `inertiaSteps` is given a release velocity of 2 px/ms
- **THEN** each step's velocity is smaller than the previous one and the sequence ends below 0.05 px/ms
- **proof:** unit

