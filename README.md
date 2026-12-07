<div align="center">

# SoulSync

### Find your musical soulmate.

A full-stack social music discovery platform that connects people through musical compatibility.

[![CI](https://github.com/ataraxea/soulsync/actions/workflows/ci.yml/badge.svg)](https://github.com/ataraxea/soulsync/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/ataraxea/soulsync?color=A8FF35)](https://github.com/ataraxea/soulsync/releases)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-000000?logo=nextdotjs)](https://nextjs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-E0234E?logo=nestjs)](https://nestjs.com/)

[Features](#features) ·
[Architecture](#architecture) ·
[Getting Started](#getting-started) ·
[Documentation](#documentation) ·
[Releases](https://github.com/ataraxea/soulsync/releases)

</div>

---

## Overview

Music is more than entertainment. It is a reflection of identity,
emotions, memories and personal experiences.

SoulSync explores how musical preferences can become the foundation
of meaningful social connections.

Users create a personalized Music DNA, discover people with similar
musical tastes, compare compatibility, build friendships and create
collaborative playlists.

The application combines a custom compatibility engine, an independent
music catalog and Spotify-powered music exploration in a modern,
desktop-first interface.

## Features

### Music DNA

- Personalized musical profiles.
- Favorite artists, tracks and genres.
- Adjustable preference weights.
- Unified local and global music search.
- MusicBrainz catalog integration.
- Music profile completion tracking.

### Compatibility Engine

- Weighted musical similarity scoring.
- Artist, track and genre comparisons.
- Compatibility confidence estimation.
- Shared musical preference breakdown.
- Personalized user recommendations.

### Social Discovery

- Public and private profiles.
- User search and discovery.
- Incoming and outgoing friend requests.
- Friend management.
- User blocking.

### Collaborative Playlists

- Personal and collaborative playlists.
- Private, friends-only and public visibility.
- Custom playlist covers.
- Track management and ordering.
- Friend-based collaboration.
- Server-side permission enforcement.

### Music Experience

- Spotify OAuth integration.
- Spotify artist, track and album search.
- Personal top artists and tracks.
- Embedded Spotify playback.
- Persistent global player across application navigation.
- Independent MusicBrainz metadata for compatibility.

### User Experience

- Desktop-first dark-themed interface.
- Animated compatibility visualizations.
- Profile avatar management.
- Toast notifications.
- Skeleton loading states.
- Accessible error and empty states.
- Custom not-found page.

<!-- screenshots:start -->
## Screenshots

### Landing Page

![Landing Page](docs/screenshots/landing.png)

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### Music DNA

![Music DNA](docs/screenshots/music-dna.png)

### Music Compatibility

![Music Compatibility](docs/screenshots/compatibility.png)

### User Discovery

![User Discovery](docs/screenshots/discover.png)

### Collaborative Playlists

![Collaborative Playlists](docs/screenshots/playlists.png)

### Music Experience

![Music Experience](docs/screenshots/music.png)


<!-- screenshots:end -->

## Architecture

SoulSync is organized as a TypeScript monorepo managed by pnpm.

```mermaid
flowchart TD
    U[User] --> WEB[Next.js Frontend]
    WEB --> API[NestJS REST API]

    API --> AUTH[Authentication]
    API --> SOCIAL[Social Discovery]
    API --> DNA[Music DNA]
    API --> PLAYLIST[Playlists]
    API --> MUSIC[Music Catalog]
    API --> SPOTIFY[Spotify Integration]

    DNA --> ENGINE[Compatibility Engine]
    SOCIAL --> ENGINE

    AUTH --> DB[(PostgreSQL)]
    SOCIAL --> DB
    DNA --> DB
    PLAYLIST --> DB
    MUSIC --> DB
    SPOTIFY --> DB

    SPOTIFY --> REDIS[(Redis)]
    MUSIC --> MB[MusicBrainz API]
    SPOTIFY --> SP[Spotify API]

    WEB --> EMBED[Spotify Embed Player]
```

### Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS, Motion, Lucide |
| State and data fetching | React Context, TanStack Query |
| Backend | NestJS, TypeScript, REST API |
| Database | PostgreSQL, Prisma ORM |
| Caching and temporary state | Redis |
| Authentication | JWT, rotating refresh sessions |
| Music integrations | Spotify Web API, MusicBrainz |
| Image processing | Sharp |
| Testing | Vitest, HTTP smoke tests |
| Code quality | ESLint, Oxlint, TypeScript |
| Infrastructure | Docker Compose |
| Package management | pnpm workspaces |
| Automation | GitHub Actions, Dependabot |

## Compatibility Engine

SoulSync implements a custom music compatibility algorithm based on
weighted Jaccard similarity.

Musical preferences are divided into three categories:

| Category | Base weight |
| --- | ---: |
| Artists | 45% |
| Genres | 30% |
| Tracks | 25% |

Each preference has an individual weight between 0 and 1.

The weighted Jaccard similarity compares the intersection and union
of two users' weighted preferences.

$$
J_w(A,B) =
\frac{\sum_i \min(A_i,B_i)}
{\sum_i \max(A_i,B_i)}
$$

The final compatibility score combines category similarities using
their respective weights.

Unavailable categories are handled through active category weight
normalization.

A separate confidence measure reflects the amount of available
musical preference data.

Compatibility is a musical similarity metric, not a psychological
assessment or a prediction of relationship success.

Spotify is used for music exploration and playback. The compatibility
engine operates on independently maintained, user-selected musical
preferences.

## Repository Structure

```text
soulsync/
├── apps/
│   ├── api/                 # NestJS backend
│   │   ├── prisma/          # Database schema and migrations
│   │   ├── src/             # Application modules
│   │   └── test/            # Backend test infrastructure
│   └── web/                 # Next.js frontend
│       └── src/
│           ├── app/         # Application routes
│           ├── components/  # Reusable UI and features
│           └── lib/         # API client and utilities
├── docs/                    # Project documentation
├── scripts/                 # Verification scripts
├── .github/                 # CI/CD and dependency automation
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
└── CHANGELOG.md
```

## Getting Started

SoulSync is distributed as a self-hosted application.

### Prerequisites

- Node.js 26.14.0
- pnpm 12.26.0
- Docker with Docker Compose
- Git

The repository includes a Node.js version file and a pnpm lockfile
for reproducible development environments.

### 1. Clone the repository

```bash
git clone https://github.com/ataraxea/soulsync.git
cd soulsync
```

### 2. Install dependencies

```bash
pnpm install --frozen-lockfile
```

### 3. Configure environment variables

Copy the provided environment templates.

PowerShell:

```powershell
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
```

Linux/macOS:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Review the environment templates and configure the required database,
Redis and authentication settings.

Generate your own secrets. Never reuse development placeholders in
production environments.

Spotify developer credentials are required only for Spotify-related
functionality.

### 4. Start infrastructure

```bash
pnpm infra:up
```

This starts the local database and cache infrastructure.

### 5. Prepare the database

```bash
pnpm db:generate
pnpm --filter @soulsync/api exec prisma migrate deploy
pnpm db:seed
```

The seed command initializes the local development catalog.

### 6. Start the backend

In the first terminal:

```bash
pnpm dev:api
```

### 7. Start the frontend

In a second terminal:

```bash
pnpm dev:web
```

### Application URLs

| Service | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| REST API | http://localhost:4000/api/v1 |
| API documentation | http://localhost:4000/docs |

## Spotify Configuration

Create an application in the Spotify Developer Dashboard and
configure its credentials in the backend environment file.

For local development, register the following redirect URI:

```text
http://127.0.0.1:4000/api/v1/integrations/spotify/callback
```

The redirect URI must match the backend configuration exactly.

Spotify functionality is subject to provider access restrictions,
account eligibility and developer policies.

The core SoulSync compatibility experience does not require
connecting a Spotify account.

## Testing

Run backend unit tests:

```bash
pnpm --filter @soulsync/api exec vitest run
```

Run the backend lint and build checks:

```bash
pnpm --filter @soulsync/api lint
pnpm --filter @soulsync/api build
```

Run the frontend checks:

```bash
pnpm --filter @soulsync/web typecheck
pnpm --filter @soulsync/web lint
pnpm --filter @soulsync/web build
```

With the local API and infrastructure running, execute the HTTP
security smoke tests:

```bash
node scripts/security-smoke.mjs
```

The smoke tests create disposable accounts in the local database.
Do not run them against production customer data.

Check dependency vulnerabilities:

```bash
pnpm audit --prod
pnpm audit
```

## Continuous Integration

GitHub Actions automatically verifies:

- Backend and frontend TypeScript.
- Unit tests.
- Code quality checks.
- Production builds.
- Dependency security audits.
- PostgreSQL migration reproducibility.

Version tags trigger an additional verification workflow before
publishing a GitHub Release.

Release archives are available from the repository's Releases page.

## Security

SoulSync includes:

- Password hashing.
- Short-lived JWT access tokens.
- HttpOnly refresh cookies.
- Hashed and rotating refresh tokens.
- Request validation and rate limiting.
- Server-side authorization.
- Encrypted Spotify provider tokens.
- Single-use OAuth state and confirmation tickets.

See [Security documentation](docs/security.md) for implementation
details and remaining production requirements.

## Documentation

- [Spotify OAuth](docs/spotify-oauth.md)
- [Playlist management](docs/playlist-management.md)
- [Global music player](docs/global-music-player.md)
- [Security](docs/security.md)
- [Release process](docs/releases.md)
- [Architecture](docs/architecture.md)
- [Changelog](CHANGELOG.md)

## Known Limitations

- Desktop-first application. Screens smaller than 768px are not supported.

- No public hosted instance is currently provided.
- Spotify playback depends on provider capabilities and availability.
- MusicBrainz search is subject to external API rate limits.
- Legacy catalog entries without MusicBrainz identifiers may require
  reconciliation.
- Uploaded media is stored on the local filesystem.
- Uploaded image URLs are publicly accessible.
- Multi-instance distributed rate limiting requires further work.
- Account deletion and additional privacy controls remain future work.

## Project Goals

SoulSync was created as a full-stack portfolio project focused on:

- Modular application architecture.
- Secure authentication and authorization.
- Relational database design.
- Third-party API integrations.
- Custom recommendation algorithms.
- Desktop-first frontend development.
- Automated testing and release engineering.

## Acknowledgements

Music metadata is provided by [MusicBrainz](https://musicbrainz.org/).

Spotify-powered functionality uses the
[Spotify Developer Platform](https://developer.spotify.com/).

SoulSync is an independent project and is not affiliated with Spotify
or MusicBrainz.

---

<div align="center">

**SoulSync — Music connects us.**

Built by [ataraxea](https://github.com/ataraxea).

</div>