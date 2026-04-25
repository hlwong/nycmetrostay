# confidence-tracking Specification

## Purpose

Track data source reliability by inspecting Provider fields to surface
confidence levels (High/Medium/Low). High confidence requires all route-based
providers; empty Provider strings indicate haversine fallback and downgrade
confidence accordingly.

## Requirements

### Requirement: Confidence shall inspect Provider fields to detect fallback usage

The application SHALL track whether each major scoring input came from a
route-based provider or a haversine fallback by inspecting the `Provider` field
in result structs (`CommuteResult.Provider`, `SubwayScoringResult.Provider`,
`POIScoringResult.Provider`).

High confidence SHALL be returned only when all three major inputs (commute,
subway, grocery/pharmacy) have non-zero values AND each has a route-based
Provider string. An empty Provider indicates haversine fallback.

Medium confidence SHALL be returned when data exists for at least 2 of the 3
major inputs but one or more use an empty/missing Provider (haversine fallback).

Low confidence SHALL mean fewer than 2 major inputs have non-zero values.

#### Scenario: Failed POI or routing lookup lowers confidence

- **WHEN** part of the location or apartment-fit input data is unavailable
- **THEN** the application normalizes the score from the remaining successful
  inputs
- **THEN** it reports a lower confidence state rather than treating the missing
  input as a zero-value apartment trait

#### Scenario: Route-based provider yields high confidence when all inputs available

- **WHEN** commute, subway, and grocery/pharmacy results all have
  `Provider = "route-based"` (or equivalent route-based provider)
- **THEN** the system returns `High` confidence

#### Scenario: Haversine fallback yields medium confidence even with data present

- **WHEN** one or more major inputs use haversine-derived values instead of
  route-based results
- **THEN** the system returns `Medium` confidence (not High) to signal reduced
  reliability
