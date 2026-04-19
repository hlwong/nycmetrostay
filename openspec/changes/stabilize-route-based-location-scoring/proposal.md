## Why

The current implementation matches the product shape well, but the location-data pipeline still mixes score-driving inputs with display-only POI context. That causes user-controlled display settings such as POI radius to influence `Location Fit`, and it leaves score-driving walking times as straight-line approximations instead of route-based results.

## What Changes

- Separate score-driving location caches from display-only POI context caches.
- Introduce route-based nearest-item calculation for the score-driving walking signals: nearest subway, nearest grocery, and nearest pharmacy.
- Add explicit invalidation rules so address and commute-setting changes refresh only the location caches they actually affect.
- Preserve the current scoring formulas while tightening the data path underneath them.

## Capabilities

### New Capabilities
- `route-based-location-scoring`: Provides route-based nearest-item inputs for score-driving subway and essentials calculations.
- `stable-location-display-context`: Separates score-driving location inputs from user-configurable display-only POI context.
- `location-refresh-invalidation`: Defines cache invalidation and recomputation rules for location-related inputs when addresses or commute settings change.

### Modified Capabilities

None.

## Impact

- Backend location integration code, especially subway and POI lookups.
- Backend persistence model for cached external payloads and refresh timestamps.
- Scoring input derivation for `Location Fit`.
- Refresh and preference-update behavior for address changes, commute-setting changes, and POI display-radius changes.
