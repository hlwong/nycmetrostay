## Why

The current POI display includes a catch-all "shopping" category that captures every non-food retail shop from OpenStreetMap — clothing boutiques, electronics stores, hardware shops, and random storefronts. These generic retail markers add noise to the map without helping apartment hunters evaluate a neighborhood's day-to-day livability. Specific grocery stores (supermarkets, bodegas, named chains) are already classified separately and used in scoring; the "shopping" catch-all is purely visual clutter.

## What Changes

- Remove the generic `shop != ""` → `"shopping"` fallback from `classifyPOI()` so non-food retail shops are no longer collected or displayed
- Remove `"Shopping"` from the `categoryFallbacks` list used during Place ID resolution
- Remove `"shopping"` and `"supermarket"` (redundant with `"grocery"`) entries from the frontend POI color/icon/label constants
- Rename the "Shopping" map layer group to "Grocery" and narrow its type routing to only `grocery` and `bodega`
- Remove the "Shopping" legend item (grocery and bodega already have their own legend entries)
- No changes to scoring logic — `"shopping"` was never used in scoring

## Capabilities

### New Capabilities

- `grocery-focused-poi-display`: POI classification and map display focuses on grocery-relevant categories (grocery, bodega) and excludes non-food retail shops

### Modified Capabilities

None. No existing spec-level requirement changes. `classifyPOI()` is an implementation detail that maps OSM tags to display categories; the specs that reference it (`transit-poi-fetching`) describe transit sub-type classification only — the shopping fallback was never spec'd.

## Impact

- **Backend**: `backend/internal/integrations/poi.go` — `classifyPOI()` and `categoryFallbacks` slice
- **Frontend**: `frontend-v2/src/lib/poi-constants.ts`, `frontend-v2/src/components/map/MapViewport.tsx`, `frontend-v2/src/components/map/POILegend.tsx`
- **Database**: Existing `poi_points` rows with `type = "shopping"` remain but won't be recreated on refresh. No schema changes.
- **No API contract changes**: `POIPoint.type` field is a free-form string; removing `"shopping"` values doesn't break the schema.
