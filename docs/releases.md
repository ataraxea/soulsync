# SoulSync Release Process

## Continuous Integration

GitHub Actions verifies:

- Backend TypeScript
- Backend unit tests
- Backend lint and build
- Frontend TypeScript
- Frontend lint and build
- Dependency security audits
- PostgreSQL migration reproducibility

CI runs on pushes, pull requests and release tags.

## Versioning

SoulSync follows Semantic Versioning:

- MAJOR: breaking changes
- MINOR: backward-compatible features
- PATCH: backward-compatible fixes

Examples:

- v1.0.0: initial MVP release
- v1.0.1: bug fixes
- v1.1.0: new features
- v2.0.0: breaking architectural changes

## Publishing

1. Complete all planned changes.
2. Update CHANGELOG.md.
3. Commit and push to main.
4. Verify GitHub Actions.
5. Create an annotated version tag.
6. Push the version tag.

Example:

    git tag -a v1.0.0 -m "SoulSync v1.0.0"
    git push origin v1.0.0

The release workflow verifies the tagged commit before publishing.

GitHub automatically attaches source archives and generated release notes.

## Distribution

SoulSync is distributed as a self-hosted application.

A public hosted deployment is not required.

Users must configure their own environment variables, PostgreSQL,
Redis and optional Spotify developer credentials.

Never include real secrets, database dumps or uploaded user files
in a release.