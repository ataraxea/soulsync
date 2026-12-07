# SoulSync Architecture

## Design Overview

SoulSync uses a modular monolith architecture with a separate
Next.js frontend and NestJS REST API.

The backend is organized around application domains rather than
a collection of unrelated endpoints.

## Backend Domains

| Domain | Responsibility |
| --- | --- |
| Auth | Authentication and session lifecycle |
| Users | User profiles and avatars |
| Music | Local and external music catalog |
| Profiles | Weighted musical preferences |
| Compatibility | Musical similarity calculations |
| Discovery | User search and recommendations |
| Friends | Social relationships and blocking |
| Playlists | Collaborative playlist management |
| Integrations | Spotify OAuth and provider communication |
| Health | Application health checks |

## Data Model

The relational data model separates users, musical metadata,
preferences and social relationships.

```mermaid
erDiagram
    User ||--o| MusicProfile : owns
    MusicProfile ||--o{ ProfileArtist : contains
    MusicProfile ||--o{ ProfileTrack : contains
    MusicProfile ||--o{ ProfileGenre : contains

    Artist ||--o{ ProfileArtist : referenced_by
    Track ||--o{ ProfileTrack : referenced_by
    Genre ||--o{ ProfileGenre : referenced_by

    Artist ||--o{ Track : performs

    User ||--o{ Playlist : owns
    Playlist ||--o{ PlaylistTrack : contains
    Track ||--o{ PlaylistTrack : referenced_by

    Playlist ||--o{ PlaylistMember : has
    User ||--o{ PlaylistMember : participates

    User ||--o{ MusicAccount : connects
```

This diagram illustrates the main domain relationships rather than
every database model, attribute and constraint.

## Authentication Flow

```mermaid
sequenceDiagram
    participant Browser
    participant API
    participant DB as PostgreSQL

    Browser->>API: Login credentials
    API->>DB: Verify user
    API->>DB: Store hashed refresh token
    API-->>Browser: Access JWT and HttpOnly cookie

    Browser->>API: Authorized request
    API-->>Browser: Protected resource

    Browser->>API: Refresh session
    API->>DB: Rotate refresh token
    API-->>Browser: New JWT and refresh cookie
```

Access tokens are maintained in frontend memory.

Refresh tokens are transported using HttpOnly cookies and stored
as hashes on the server.

## Compatibility Calculation

The compatibility engine compares user-selected preference weights.

Artist, track and genre similarities are calculated independently
using weighted Jaccard similarity.

The engine combines category scores and calculates a separate
confidence measure.

Saved compatibility data is invalidated when musical preferences
change.

## Music Catalog Integration

```mermaid
sequenceDiagram
    participant User
    participant Web as Frontend
    participant API as NestJS
    participant DB as PostgreSQL
    participant MB as MusicBrainz

    User->>Web: Search for music
    par Local catalog
        Web->>API: Search local catalog
        API->>DB: Query music metadata
        DB-->>API: Local results
        API-->>Web: Local results
    and External catalog
        Web->>API: Search external catalog
        API->>MB: Search metadata
        MB-->>API: MusicBrainz results
        API-->>Web: External results
    end

    User->>Web: Select external result
    Web->>API: Import selected MBID
    API->>MB: Retrieve metadata
    API->>DB: Upsert catalog record
    API-->>Web: Internal catalog identifier
```

The external catalog does not write every search result to the
database. Records are imported when explicitly selected.

Internal identifiers remain independent of provider identifiers.

## Spotify Integration

Spotify integration is separated from musical compatibility.

Provider access tokens and refresh tokens are encrypted at rest.

Redis supports short-lived OAuth state and confirmation tickets.

Playback uses Spotify embeds rather than hosting or redistributing
audio content.

## Frontend Architecture

The frontend uses:

- Next.js App Router.
- React Context for authentication and player state.
- TanStack Query for server-state management.
- Shared UI and feature components.
- Persistent authenticated layouts.
- Desktop-first styling and motion.

The global player is placed above individual application pages
to preserve its component state during navigation.

## Infrastructure

Docker Compose provides the local PostgreSQL and Redis services.

GitHub Actions validates code quality, tests, builds, dependency
audits and database migrations.

GitHub Releases distributes versioned source code.

## Architectural Trade-offs

The modular monolith avoids the deployment and operational
complexity of microservices at the MVP stage.

PostgreSQL is the authoritative store for application data.

External music metadata is cached and rate-limited to reduce
unnecessary provider requests.

Local file storage simplifies development but requires a persistent
storage strategy for production deployment.

Distributed rate limiting, private media storage and additional
privacy controls remain future improvements.