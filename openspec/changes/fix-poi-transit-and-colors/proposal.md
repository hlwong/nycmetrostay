## Why

Two gaps found during QA: (1) no transit POIs appear on the map despite the frontend having transit category groups and legend entries — the Overpass query and backend classifier never fetch or produce transit data. (2) Pharmacy and Parks POIs share the same green color (`#22c55e`), making them indistinguishable on the map. Both issues are in the spec — fix them at the spec level before code.

## What Changes

- **Add transit POI fetching** — extend the Overpass query to include `railway=station`, `public_transport=stop_position`, and `highway=bus_stop`. Add transit classification to `classifyPOI()` (subway_station, train_station, bus_stop categories).
- **Fix Pharmacy color collision** — change Pharmacy color from `#22c55e` (green, same as Parks) to `#06b6d4` (cyan) in the POI color scheme. Parks stays green. Update both `MapViewport.tsx` and `POILegend.tsx`.

## Capabilities

### New Capabilities

- `transit-poi-fetching`: The POI display refresh SHALL fetch transit stations and stops from Overpass (`railway=station`, `public_transport`, `highway=bus_stop`) and classify them as distinct transit sub-categories (subway, train, bus). Transit POIs SHALL render in the existing Transit layer with `#3b82f6` (blue).

### Modified Capabilities

- `poi-marker-clustering`: Change the Pharmacy color spec from `#22c55e` (green, collides with Parks) to `#06b6d4` (cyan). Parks remains `#22c55e`. Update the "Pharmacy cluster badge shows pharmacy color" scenario.

## Impact

- **Affected code**: `backend/internal/integrations/providers.go` (Overpass query additions + `classifyPOI()` transit cases + Place ID resolution type guard), `frontend-v2/src/components/map/MapViewport.tsx` (`POI_COLORS`, `CATEGORY_LABELS`, category grouping logic), `frontend-v2/src/components/map/POILegend.tsx` (`POI_COLORS`, `CATEGORY_LABELS`)
- **No breaking changes** — adds new POI data, changes one color. Existing POIs unaffected.
- **Cost**: Transit stations are fetched by the same Overpass query (free). No new API calls.
