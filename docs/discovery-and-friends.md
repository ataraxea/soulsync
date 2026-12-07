# SoulSync Discovery and Friends

## Discovery

Authenticated users can search public profiles by username
or display name.

Recommendations use the independent SoulSync Compatibility
Engine. Spotify data is not used for ranking.

Recommendation score:

R = similarity * (0.5 + 0.5 * confidence / 100)

Confidence represents preference coverage.

## Candidate Selection

Recommendations evaluate up to 200 recent eligible profiles.

Private users, blocked users, existing friends and users with
pending requests are excluded.

The API reports whether its candidate pool was truncated.

## Friendship

A friendship is represented by a single unordered user pair.

Supported states:

- PENDING
- ACCEPTED
- DECLINED
- BLOCKED

Only the recipient can accept or decline a pending request.

A declined request may be replaced by a new request.

## Blocking

Blocking terminates the current friendship and removes
stored compatibility results.

Blocked users are excluded from Discovery and Compatibility.

Only the blocker can remove the block.

Unblocking does not restore a previous friendship.

## Concurrency

Pair-specific PostgreSQL transaction advisory locks serialize
friendship mutations and compatibility calculations.

## Limitations

The initial candidate pool is bounded and does not provide
exhaustive global ranking.

The friendship schema supports one block direction per pair.

Blocking currently applies to social actions, discovery and
compatibility. Anonymous public profile routes retain their
existing public visibility semantics.

Further privacy hardening and concurrency integration tests
are planned before production deployment.