## Context

The current scoring formulas are already concrete and aligned with the product. The main mismatch is lower in the stack: the implementation currently uses one POI payload for both scoring and display, and score-driving walking times are derived from straight-line approximations rather than route-based results.

This creates two contract problems:
- changing the user POI display radius can change `Location Fit`
- nearest subway, grocery, and pharmacy values are less realistic than the spec intends

The goal of this change is not to redesign scoring. It is to tighten the data path underneath the existing scoring model so ranking becomes more stable and the highest-value walking signals become more trustworthy.

## Goals / Non-Goals

**Goals:**
- Separate score-driving location data from display-only POI context.
- Use route-based walking results for the score-driving nearest-item signals only.
- Keep API cost and implementation complexity bounded by routing only a small candidate set.
- Add explicit invalidation rules so cached scoring inputs refresh when relevant source inputs change.

**Non-Goals:**
- Redesign the `Location Fit` or `Apartment Spec Fit` formulas.
- Introduce route-based walking for every displayed POI category.
- Add a new routing platform, isochrone model, or full neighborhood-routing engine.
- Change manual-refresh-only product behavior.

## Decisions

### 1. Split score-driving and display-only POI caches

The system stores separate cached payloads for score-driving location inputs and user-configurable display context.

Score-driving cache:
- nearest grocery candidates/results
- nearest pharmacy candidates/results
- fixed-window essentials redundancy result

Display cache:
- all display POI categories
- user-selected radius context

Alternative considered: keep a single POI payload and reinterpret it differently for score and UI.
Why not chosen: it makes ranking unstable whenever the display radius changes and keeps the cache semantics ambiguous.

### 2. Route only the nearest score-driving candidate sets

The system fetches nearby candidates cheaply, sorts them by straight-line proximity, and routes only the top few candidates for:
- subway stations
- grocery stores
- pharmacies

It then keeps the best routed result for scoring.

Alternative considered: route every nearby POI.
Why not chosen: it would add cost and complexity without improving the score enough for this personal-use tool.

Alternative considered: keep straight-line approximation for all score-driving signals.
Why not chosen: it undermines the product promise of real walking results where users care most.

### 3. Keep redundancy scoring fixed and cheap

The essentials redundancy bonus continues to use a fixed scoring window and does not require route-based counting for every candidate. This keeps the bonus stable without turning a 3-point signal into the most expensive part of the score.

Alternative considered: route-based redundancy counting.
Why not chosen: it would consume more calls than the signal is worth.

### 4. Invalidate caches by source-input changes, not by display browsing

The system invalidates location caches when their real inputs change:
- address or geocoded location change -> invalidate geocode-dependent location caches
- commute destination/time change -> invalidate commute cache only
- display POI radius change -> invalidate display-only POI cache only

Alternative considered: recompute everything on all preference changes.
Why not chosen: it increases cost and still leaves display-vs-score coupling unclear.

### 5. Keep the frontend-v2 contract mostly stable

The UI continues to consume the same overall score model and context sections. The main backend/API changes are in how score-driving inputs are cached and derived, not in broad product behavior.

Alternative considered: redesign the board to surface all new cache distinctions.
Why not chosen: the user benefit comes from more stable rankings and more believable walking numbers, not from exposing backend cache internals.

## Risks / Trade-offs

- [Route-based top-N candidate lookup may still miss the true best option] -> Route a small but non-trivial candidate set rather than only the nearest straight-line candidate.
- [Splitting scoring/display caches adds model complexity] -> Keep the split limited to the location domains that currently violate the spec.
- [External routing for score-driving categories can still fail] -> Preserve current degraded behavior and lower confidence rather than blocking comparison.
- [Cache invalidation mistakes could produce stale or surprising scores] -> Make invalidation rules explicit in code and tests for address, commute-setting, and display-radius changes.

## Migration Plan

- Add the new scoring/display cache fields and timestamps to the apartment persistence model.
- Leave existing apartments valid by treating missing new cache fields as requiring refresh when first accessed.
- Continue to preserve current resolved apartment facts and score outputs during the transition.

## Open Questions

- How many top candidates per category should be routed by default before picking the best result.
- Whether subway line diversity should continue to use a fixed walk window from routed nearest results only or a slightly broader candidate set.
