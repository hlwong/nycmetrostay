## Why

The current location-scoring behavior is close to intended product goals, but two contracts remain ambiguous:

- POI display-radius changes currently clear cached display context, while the spec language implies the prior context remains visible but stale until refresh.
- Score and display caches are split, but scoring code still has a legacy shared-payload fallback path that can temporarily re-couple score and display inputs.

This change clarifies those contracts so product behavior is predictable and tests can enforce the intended boundaries.

## What Changes

- Clarify that POI display-radius changes preserve prior display context as stale context until an explicit POI refresh.
- Clarify invalidation rules to separate "mark stale" from "delete payload" for display-only cache changes.
- Define legacy shared-payload fallback as transitional only, with bounded conditions.
- Define strict split-cache behavior once dedicated scoring/display payloads exist for an apartment.
- Add explicit verification requirements for radius-stale behavior and split-cache isolation.

## Capabilities

### Modified Capabilities

- `stable-location-display-context`
- `location-refresh-invalidation`
- `route-based-location-scoring`

## Impact

- Backend invalidation and scoring-input selection logic.
- UI stale-context messaging semantics on POI-radius preference changes.
- Contract tests for cache behavior and split-cache isolation.
