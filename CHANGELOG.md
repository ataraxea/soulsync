# Changelog

All notable changes to SoulSync will be documented here.

The project follows Semantic Versioning.

## [Unreleased]

## [1.0.0] - 2026-12-07

### Added

- User registration and authentication.
- JWT access tokens and rotating refresh sessions.
- Public and private user profiles.
- Profile avatar management.
- Music DNA with weighted musical preferences.
- Music compatibility scoring engine.
- Music-based user recommendations.
- User discovery and search.
- Friend requests and blocking.
- Collaborative playlists.
- Playlist covers and track ordering.
- Spotify OAuth integration.
- Spotify music search and top music.
- Persistent global music player.
- MusicBrainz catalog integration.
- Unified artist and track search.
- Expanded music genre catalog.
- Desktop-first dark-themed interface.
- Toast notifications and loading states.
- Custom error and not-found pages.
- Unit tests and security smoke tests.

### Development and automation

- Automated GitHub Actions CI pipeline.
- Automated GitHub Releases.
- Database migration verification.
- Dependency security audits.
- Dependabot configuration.
- Project architecture and setup documentation.

### Security

- Encrypted Spotify provider tokens.
- Hashed refresh tokens.
- Request validation and rate limiting.
- Server-side access control.
- Unique music catalog identifiers.
- Dependency vulnerability remediation.

### Known limitations

- Desktop-first application. Screens smaller than 768px are not supported.

- Self-hosted application; no public hosted instance.
- Spotify connection requires developer configuration.
- Spotify playback depends on provider availability.
- MusicBrainz requests are limited by provider policies.
- Uploaded media is stored on the local filesystem.
- Distributed rate limiting is not implemented.