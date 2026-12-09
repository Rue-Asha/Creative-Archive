## MODIFIED Requirements

### Requirement: Artist matching on autofill
Saving an album or song picked from Deezer with "Add artist" ticked (the default) SHALL link the existing Artist entry
with the same Deezer id, or else create one with status none and the Deezer photo. Unticking "Add artist" SHALL store
the artist name as text only. Two artists with the same name and different Deezer ids SHALL stay separate entries.

#### Scenario: Ensure artist reuses the same Deezer id
- **WHEN** `ensureArtist` is called twice with Deezer id `100` and name "Frank Ocean"
- **THEN** the first call returns `created: true`, the second the same id with `created: false`, and one artist exists
- **proof:** unit

#### Scenario: Same name with different Deezer ids stays separate
- **WHEN** `ensureArtist` is called with name "Nova" and Deezer ids `201` and `202`
- **THEN** two artist entries named "Nova" exist
- **proof:** unit

#### Scenario: Autofill creates the artist with status none and photo
- **WHEN** "Blonde" is searched on `/add/album`, the result picked and saved with "Add artist" ticked
- **THEN** the album links to a new artist "Frank Ocean" whose status is "No status" and whose image is stored locally
- **proof:** unit

#### Scenario: Autofill links an existing artist
- **WHEN** an artist "Frank Ocean" with the fake Deezer id `fake-ar-1` is seeded and the track "Nikes" is added by search
- **THEN** the song links to the seeded artist and still exactly one "Frank Ocean" artist exists
- **proof:** unit

#### Scenario: Unticking Add artist stores the name only
- **WHEN** "Blonde" is picked, "Add artist" unticked and saved
- **THEN** the album shows "Frank Ocean" as plain text and no artist entry exists
- **proof:** unit
