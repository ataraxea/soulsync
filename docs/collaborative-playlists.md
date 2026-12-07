# SoulSync Collaborative Playlists

## Overview

SoulSync users can create and share music playlists
independently of external music accounts.

## Visibility

- PRIVATE: owner and active collaborators.
- FRIENDS: owner, collaborators and accepted friends.
- PUBLIC: authenticated viewers, subject to blocking.

Public discovery additionally requires a public owner profile.

## Permissions

Owners manage playlist settings, membership and deletion.

Collaborators can add, remove and reorder tracks.

Viewers have read-only access.

Collaborators must remain friends with the owner.
Removing a friendship or blocking a user revokes
shared playlist memberships.

## Limits

- 200 tracks per playlist.
- 20 invited collaborators per playlist.
- Duplicate tracks are not permitted.

## Consistency

Playlist mutations use PostgreSQL transactions and row locks.

Track positions are unique and zero-based.

Reordering validates the complete set of track identifiers.

Temporary position offsets avoid uniqueness conflicts
during reordering.

## Spotify

Playlists are stored locally in SoulSync.

The current playlist API accepts internal catalog track IDs.

Spotify search, account connections and playback are handled
by the separate Spotify integration module.

Spotify playlist synchronization and external catalog
mapping are not implemented in this version.

## Limitations

Membership is granted directly by the owner to an existing
friend. A separate invitation acceptance flow is not yet
implemented.

Multi-user concurrency and privacy edge cases require
additional integration testing before production deployment.