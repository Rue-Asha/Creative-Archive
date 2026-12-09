## MODIFIED Requirements

### Requirement: Tag input
The entry form SHALL let Rue add tags with autocomplete from existing (used) tags, matching case-insensitively
including non-ASCII, create new tags by typing a new name, and remove a tag before saving.

#### Scenario: Add a tag with autocomplete
- **WHEN** a seeded entry carries "Ästhetik" and "äst" is typed into the tag input of another entry's form
- **THEN** "Ästhetik" is suggested, choosing it adds the chip, and after Save the reopened edit form shows the chip "Ästhetik"
- **proof:** e2e

#### Scenario: Typing an existing tag in other case reuses it
- **WHEN** a seeded entry carries "Ästhetik", and "ÄSTHETIK" is typed and confirmed with Enter in another entry's tag input and saved
- **THEN** the reopened edit form shows the chip "Ästhetik" and `GET /__test/counts` reports one tag
- **proof:** unit

#### Scenario: Remove a tag
- **WHEN** a tag chip's remove button is pressed in the edit form and the entry saved
- **THEN** the reopened edit form no longer shows that tag
- **proof:** unit
