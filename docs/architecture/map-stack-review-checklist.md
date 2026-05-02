# Map stack review checklist

Use this checklist before merging changes that touch the map stack.

## 1) Coordinate handling

- [ ] Exactly one canonical rule defines “has coordinates”.
- [ ] `0,0` never renders as a real pin.
- [ ] Missing coordinates normalize consistently at the DTO/UI boundary.
- [ ] The map shows a visible “X not shown” count when apartments are omitted.
- [ ] Board and map use the same coordinate validity rule.

## 2) Refresh semantics

- [ ] `map_data` is documented as a first-class refresh domain.
- [ ] The refresh domain states what it refreshes.
- [ ] The refresh domain states what it does **not** refresh.
- [ ] Partial success and failure are visible to the user.
- [ ] Refresh behavior does not diverge silently between board and map.

## 3) Backend retention

- [ ] `poiDisplay` is the single source of truth for retained POI dots.
- [ ] `subwayScoring` does not duplicate POI storage.
- [ ] Route polyline storage includes precision metadata.
- [ ] Freshness timestamps update atomically with data writes.
- [ ] Derived geometry invalidates when the address changes.

## 4) DTO contract

- [ ] `MapDataApartment` stays lean and purpose-built.
- [ ] The DTO contains only map-relevant fields.
- [ ] Board-only notes, tags, and review fields stay out of the map.
- [ ] `RoutePolyline` includes both the encoded line and precision.
- [ ] Frontend map rendering works from the DTO alone.

## 5) Shell ownership

- [ ] The drawer is owned only at shell level.
- [ ] Tab state is owned only at shell level.
- [ ] Banners and errors are owned only at shell level.
- [ ] Refresh-domain state is not duplicated across hooks.
- [ ] Board and map remain sibling surfaces, not competing roots.

## 6) Leaflet lifecycle

- [ ] The map survives hide/show transitions without blanking.
- [ ] Returning to the map triggers size invalidation or an equivalent fixup.
- [ ] `fitBounds()` runs only when the map is ready and visible.
- [ ] No duplicate Leaflet instances are created on tab toggles.
- [ ] Async data that arrives while the map is hidden still renders correctly on return.

## 7) Failure behavior and provenance

- [ ] Live, cached, and demo data are distinguishable.
- [ ] The shell displays explicit source and provenance state.
- [ ] Backend-down fallback does not look like live data.
- [ ] Map fallback behavior is visible.
- [ ] Demo seed data and cached fallback data are distinguishable.

## 8) Visual density

- [ ] Default POI toggles keep the map readable.
- [ ] Viewport filtering trims off-screen POIs.
- [ ] Territory mode does not overwhelm the viewport.
- [ ] Pin labels and scale still make apartment identity clear.
- [ ] Color semantics are unambiguous:
  - [ ] border color = freshness
  - [ ] dot color = POI category

## 9) Board/map consistency

- [ ] Both tabs read from the same apartment truth.
- [ ] Editing on the board is reflected on the map.
- [ ] Map refresh does not mutate board scoring semantics.
- [ ] Any divergence between board and map is explained clearly to the user.

## 10) Docs and generated docs

- [ ] `docs/ARCHITECTURE.md` remains generated and thin.
- [ ] Narrative architecture lives in `docs/architecture/`.
- [ ] `repo-doc` points readers to the narrative docs.
- [ ] Regenerating docs does not erase the architecture explanation.
- [ ] A single canonical map-stack overview exists.

## Suggested smoke scenarios

### A. Backend down, open Map

- Map opens.
- Fallback state is visible.
- Provenance is visible.
- No blank dead-end appears.

### B. Edit apartment address, then open Map

- Old geometry invalidates.
- Map does not show a stale pin.
- Board and map stay consistent.

### C. Refresh `map_data`

- POIs and routes update.
- Freshness updates.
- Board semantics stay coherent or are explicitly labeled stale.

### D. 30 apartments on screen

- The map stays legible.
- POIs do not become soup.
- The map remains exploratory, not decorative.

### E. Switch tabs during load

- No blank map appears.
- No duplicate Leaflet instance appears.
- The map still renders after return.

## Merge gate questions

Before merging, answer yes to all three:

1. Can users tell what data they are seeing?
2. Can the map survive tab switching and fallback states?
3. Can the backend and frontend stay in sync without hidden coupling?
