## Why

POI markers on the map currently show a hover-only tooltip with name and distance. Users cannot interact with individual POIs — no persistent popup, no way to open a POI in Google Maps for ratings, reviews, hours, or photos. Since OSM data provides no ratings, the natural way to get that context is a Google Maps handoff per POI.

This change makes POI dots clickable, turning them into persistent popups with a "View on Google Maps" action so users can get the full Google context for nearby locations.

## What Changes

- Replace `MapTooltip` (hover-only) with `MapPopup` (click-toggle) on POI circle markers.
- Popup displays: POI name, distance, type/category, and a "View on Google Maps" link.
- All visible POIs get clickable popups — transit stations (uncapped) and nearest 3 per other category (already the existing filtering logic).
- Depends on `google-maps-handoff` providing a `buildPOIMapsUrl()` utility in `google-maps-url.ts` for the handoff link.

## Capabilities

### New Capabilities
- `poi-interaction`: persistent clickable POI popups on the map with per-POI Google Maps handoff.

### Modified Capabilities
- None

## Impact

- `frontend-v2/src/components/map/MapViewport.tsx` — replace `MapTooltip` with `MapPopup` in `POICircleMarker`, add click handler.
- `frontend-v2/src/utils/google-maps-url.ts` — add `buildPOIMapsUrl()` (in google-maps-handoff change, dependency of this change).
- Test files for MapViewport or new POI-specific tests.
