# SoulSync Security

## Authentication

- Short-lived JWT access tokens.
- HttpOnly refresh cookies.
- Hashed refresh tokens.
- Refresh token rotation.
- Session invalidation on logout.
- Password hashing.

## Authorization

- Private profile access restrictions.
- Server-side playlist permissions.
- Owner-only cover management.
- Friendship and blocking restrictions.
- Validated request DTOs.

## Spotify

- Single-use OAuth state.
- Short-lived confirmation tickets.
- User-bound connection confirmation.
- Encrypted provider tokens.
- No provider tokens exposed to the frontend.

## Music catalog

- Authenticated external catalog imports.
- Request rate limiting.
- Unique MusicBrainz identifiers.
- Bounded retry for unique constraint conflicts.
- Reproducible genre migration.

## Verification

Run the unit tests:

    pnpm --filter @soulsync/api exec vitest run

Start the local API and run:

    node scripts/security-smoke.mjs

The smoke test creates disposable local accounts.

## Remaining production requirements

- HTTPS and secure production cookies.
- Production secret management.
- Database backups and restore verification.
- Automated secret scanning.
- Distributed MusicBrainz rate limiting.
- Uploaded file lifecycle management.
- Private media authorization where required.
- Concurrent operation integration testing.
- Account deletion and privacy controls.
- Spotify developer policy and branding review.

Uploaded avatar and playlist cover URLs are currently public.
Playlist privacy does not provide private image storage.

Do not use production customer data for development smoke tests.