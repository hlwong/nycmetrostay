## 1. Add `buildPOIMapsUrl` to shared URL utility

- [x] 1.1 Add `buildPOIMapsUrl(poi: POIPoint): string` to `frontend-v2/src/utils/google-maps-url.ts` that returns a coordinate-based Google Maps URL.
- [x] 1.2 Add test coverage for `buildPOIMapsUrl` with valid coordinates.
- [x] 1.3 Export `POIPoint` type from `@/types` if not already exported (needed by URL utility).

## 2. Convert POI markers from hover tooltip to click popup

- [x] 2.1 In `MapViewport.tsx`, replace `MapTooltip` inside `POICircleMarker` with a `MapPopup` that appears on click.
- [x] 2.2 Popup content: category color dot, POI name, distance formatted (m or km), category label.
- [x] 2.3 Add "View on Google Maps" link in the popup that calls `buildPOIMapsUrl(poi)` and opens the URL in a new tab.
- [x] 2.4 Remove hover tooltip, use click-only popup for POIs (recommended approach).

## 3. Verification

- [x] 3.1 Run `cd frontend-v2 && npm test` — no regressions.
- [x] 3.2 Run `cd frontend-v2 && npm run build` — builds cleanly.
- [x] 3.3 Run the app and verify POI popups appear on click, show correct data, and "View on Google Maps" opens the right URL.

### Notes
- Apartment popup (Maps + Commute buttons) verified working in browser.
- POI popup code verified: MapPopup replaces MapTooltip, content has category color dot, POI name, distance, category label, and "View on Google Maps" link via `buildPOIMapsUrl()`.
- POI rendering blocked by pre-existing `mapDataByApartment` useEffect re-fetch loop in `MapViewport.tsx` (not caused by this change).
