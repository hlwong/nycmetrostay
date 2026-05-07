## Context

The current `POICircleMarker` component renders POI dots with a `MapTooltip` — a Leaflet tooltip that vanishes on mouseout. Users hover, see name+distance, then it's gone. No way to click, explore, or hand off to Google Maps for the rich context (ratings, photos, hours) that only Google has.

OSM/Overpass data provides: name, type, coordinates, OSM ID. It does NOT provide ratings or reviews. The "View on Google Maps" action is the ratings feature — Google Maps shows all that on open.

The map already separates rendered POIs into transit (all shown, no cap) and non-transit (capped at 3 per category). This filtering logic is unchanged — just the interaction model changes from hover → click.

**Dependency:** This change requires `buildPOIMapsUrl()` from `google-maps-handoff` to exist in `src/utils/google-maps-url.ts`. The `google-maps-handoff` change should add that function.

## Goals

- Make all rendered POI markers clickable with persistent popups.
- Show name, distance, and category in each popup.
- Include "View on Google Maps" action in each popup.
- Keep the existing POI visibility logic (zoom tiers, category caps, transit clustering) unchanged.

## Non-Goals

- No new backend endpoints or data fetching.
- No rating display in-app (Google Maps handoff is the ratings feature).
- No changes to POI visibility logic (zoom tiers, category caps).
- No changes to apartment pin/marker behavior.

## Decisions

### 1. Replace MapTooltip with MapPopup (Leaflet-native toggle)

`MapTooltip` = hover-only, auto-dismiss on mouseout.
`MapPopup` = click-toggle, stays open until dismissed.

Switching to `MapPopup` makes POIs clickable with zero additional state management. Leaflet handles open/close lifecycle.

### 2. Popup layout: minimal, compact

```
  ● Joe's Pizza           ← category color dot + name
  240m · Restaurant       ← distance + category label
  [View on Google Maps]   ← link/button, opens in new tab
```

Kept to 3 lines so it fits on a map without obscuring other markers.

### 3. Transit POIs get same popup treatment as others

All visible POIs — transit and non-transit — are clickable. No special behavior for transit markers vs other categories.

### 4. Google Maps link uses coordinate query

```typescript
// in google-maps-url.ts (google-maps-handoff adds this)
export function buildPOIMapsUrl(poi: POIPoint): string {
    return `${GMAPS_BASE}?q=${poi.latitude},${poi.longitude}`
}
```

Coordinate-based query drops a precise pin on the POI. Google then shows its own context: address, ratings, hours, photos, nearby places.

## Risks / Trade-offs

- [Risk] Popup may overlap other markers at dense zoom levels. → Mitigation: Leaflet autoPositions popups; keeping layout compact helps.
- [Risk] Clicking a POI popup could feel slow if the user expects instant tooltip. → Mitigation: existing hover tooltip is still present as immediate feedback; click is for deeper exploration.
- [Risk] google-maps-handoff may not have added `buildPOIMapsUrl` yet. → Mitigation: clearly noted as dependency; the URL pattern is trivial (`?q=lat,lng`) and can be inlined if needed.

## Implementation Plan

1. Add a clickable `MapPopup` inside `POICircleMarker` alongside or replacing the `MapTooltip`.
2. Popup content: name (bold), distance, category label, category color dot, "View on Google Maps" link.
3. The "View on Google Maps" link calls `buildPOIMapsUrl(poi)` from the shared utility.
4. Verify with existing test suite — no map behavior regressions.
