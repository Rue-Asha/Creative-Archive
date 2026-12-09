## MODIFIED Requirements

### Requirement: Influencer handle prefill
Pasting a profile URL into the URL field of a type with a handles field (influencer, magazine) SHALL fill the matching
handle field: Instagram, TikTok and YouTube profile URLs fill that platform's handle, any other http(s) URL fills only
the website field, and post or video URLs (Instagram posts/reels, TikTok videos, YouTube videos and shorts) SHALL fill
nothing. A handle field that already holds a value SHALL NOT be overwritten. The URL preview runs as usual alongside.

#### Scenario: Profile URLs map to handles
- **WHEN** `handlesFromUrl` gets `https://www.instagram.com/someone/`, `https://instagram.com/someone`, `https://www.tiktok.com/@someone`, `https://m.youtube.com/@someone` and `https://www.youtube.com/c/someone`
- **THEN** it returns `{ instagram: 'someone' }`, `{ instagram: 'someone' }`, `{ tiktok: 'someone' }`, `{ youtube: 'someone' }` and `{ youtube: 'someone' }`
- **proof:** unit

#### Scenario: Unknown platform fills only the website
- **WHEN** `handlesFromUrl` gets `https://someone.blog/about`
- **THEN** it returns `{ website: 'https://someone.blog/about' }`
- **proof:** unit

#### Scenario: Post and video URLs give no prefill
- **WHEN** `handlesFromUrl` gets `https://www.instagram.com/p/Cx1/`, `https://www.instagram.com/reel/Cx2/`, `https://www.tiktok.com/@someone/video/123`, `https://www.youtube.com/watch?v=abc`, `https://www.youtube.com/shorts/abc` and `https://youtu.be/abc`
- **THEN** each returns null
- **proof:** unit

#### Scenario: Pasting an Instagram profile fills the handle
- **WHEN** `https://www.instagram.com/someone/` is pasted on `/add/influencer`
- **THEN** the Instagram handle field reads "someone", the other handle fields stay empty, and "No preview found" shows
- **proof:** component

#### Scenario: Pasting another site fills the website field
- **WHEN** `https://brand.example/` is pasted on `/add/influencer`
- **THEN** the Website field reads `https://brand.example/` and the Instagram, TikTok and YouTube fields stay empty
- **proof:** component

#### Scenario: A typed handle is not overwritten
- **WHEN** "mine" is typed into the Instagram handle field and then `https://www.instagram.com/someone/` is pasted
- **THEN** the Instagram handle field still reads "mine"
- **proof:** component

#### Scenario: Pasting a post URL fills no handle
- **WHEN** `https://www.instagram.com/p/Cx1/` is pasted on `/add/influencer`
- **THEN** every handle field, the website included, stays empty
- **proof:** component

#### Scenario: Pasting a profile on a magazine fills the handle
- **WHEN** `https://www.instagram.com/someone/` is pasted on `/add/magazine`
- **THEN** the Instagram handle field reads "someone", the TikTok, YouTube and Website fields stay empty, and "No preview found" shows
- **proof:** component

#### Scenario: Pasting a magazine's site fills name, image and website
- **WHEN** `https://brand.example/` is pasted on `/add/magazine`
- **THEN** the name field reads "Maison Example", the preview image shows, and the Website field reads `https://brand.example/` with the other handle fields empty
- **proof:** component
