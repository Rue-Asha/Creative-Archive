## MODIFIED Requirements

### Requirement: Placeholder for entries without image
An entry without an image SHALL show a placeholder plate in one of the fingerprint's calm tones, picked from its title so
an entry keeps its tone wherever it shows, with the title's initials, on cards and on the detail page — never a broken image.

#### Scenario: Entry without image shows a tinted placeholder with initials
- **WHEN** a list holds a book "Kitchen Confidential" without image
- **THEN** its card shows a placeholder image named "Kitchen Confidential" with the text "KC" and no `<img>` element
- **proof:** component
