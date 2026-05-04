## Why

Three gaps emerged from a systematic spec-vs-implementation audit: the `confidence()` function ignores the Provider field that distinguishes route-based results from haversine fallbacks (violating the spec's "without fallback" requirement), commute scenario details (destination + arrive-by time) are not visible on the comparison workbench, and POI categories lack visual distinction between scoring-critical inputs (grocery/pharmacy) and context-only outputs. These gaps reduce user trust in scores and make it harder to compare apartments under different commute scenarios.

## What Changes

- **Backend**: Update `confidence()` to check Provider fields — return High only when all major inputs use route-based providers, Medium when any used fallback (haversine), Low when data is missing
- **Frontend-v2 UI**: Add a new "Commute scenario" row showing destination address and arrive-by time on the comparison board
- **Frontend-v2 UI**: Display commute arrive-by hour/minute in preferences panel with current values visible
- **Frontend-v2 UI**: Distinguish scoring-critical POI categories (grocery, pharmacy) from context-only categories (bodega, shopping, parks, restaurants, etc.) in the collapsed POI context section

## Capabilities

### Modified Capabilities
- `apartment-comparison-workbench`: Adds commute scenario display row and POI category distinction
- `route-based-location-scoring` (stabilize-change): Updates confidence requirement to track Provider field for fallback detection

## Impact

- `backend/internal/scoring/scoring.go`: Modify `confidence()` function to inspect Provider fields
- `frontend-v2/src/App.tsx`: Add commute scenario row, POI category visual distinction
- `frontend-v2/src/workbench.ts`: Add new sort/display logic if needed
- No API contract changes — all work is in scoring logic and UI rendering
