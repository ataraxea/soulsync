# SoulSync Compatibility Engine

Algorithm version: 1.0

## Overview

SoulSync compares independently selected music preferences
using weighted similarity metrics.

The compatibility engine does not use Spotify listening
history or Spotify-derived user metrics.

## Similarity Metrics

| Category | Algorithm | Weight |
| --- | --- | --- |
| Artists | Weighted Jaccard | 45% |
| Genres | Cosine Similarity | 30% |
| Tracks | Weighted Jaccard | 25% |

Scores range from 0 to 100.

Missing categories are excluded and available weights
are normalized.

## Confidence

Confidence measures preference coverage, not statistical
certainty or interpersonal compatibility.

Target preference counts:

- Artists: 5
- Genres: 3
- Tracks: 5

Sparse profiles receive lower confidence even when
their similarity score is high.

## Persistence

Compatibility pairs are stored in canonical UUID order.

Each unordered pair has a single database record.

Preference updates invalidate stored results.

The engine version is stored with every calculation.

## Privacy

Authentication is required.

Private target profiles are excluded from comparisons
and saved match listings.

Self-comparison is not supported.

## Limitations

This is a music taste similarity heuristic, not a
prediction of relationship success.

Weights, labels and confidence thresholds are MVP
design decisions and require future validation.