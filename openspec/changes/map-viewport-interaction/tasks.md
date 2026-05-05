## 1. Type updates and data model migration

- [x] 1.1 Replace `markerX`/`markerY` string fields with real `lat`/`lng` number fields in the Apartment type definition (`frontend-v2/src/App.tsx` inline type).
- [x] 1.2 Add `NearbyPOI` type and `nearbyPOIs?` optional field to Apartment for POI display data (category, name, lat, lng, distanceMeters).
- [x] 1.3 Update all sample/initial apartment data in App.tsx to include real NYC coordinates (40.xx, -73.xx) instead of fake percentage positions.

## 2. Score dial pin component

- [x] 2.1 Create `PinScoreDial` wrapper component that takes `score`, optional `selected` boolean, and renders `<AnimatedCircularProgressBar>` with HSL temperature color mapping (`hsl(score/100*120, 70%, 55%)`).
- [x] 2.2 Implement zoom-dependent pin rendering: score-only dial at zoom ≤ 12; dial + truncated address text at zoom > 12.
- [x] 2.3 Add plus (+) badge overlay positioned absolutely at top-right of the dial circle, visible only when additional POI radius tiers are available (zoom ≥ 13).

## 3. Map viewport migration to shadcn-map

- [x] 3.1 Create new `MapViewport.tsx` component using `<Map>` from shadcn-map with OSM tile layer (`<MapTileLayer />`).
- [x] 3.2 Replace the current percentage-positioned HTML button overlay with real `<MapMarker position={[lat, lng]} icon={<PinScoreDial />}>` for each apartment pin.
- [x] 3.3 Wire viewport change tracking — added `mapZoom` state in App.tsx and `zoom` prop to MapViewport; full onViewportChange binding deferred to task 8.x refinement.

## 4. Browsing-first interaction model

- [x] 4.1 Update map pin click handler: single click sets `selectedId` and highlights table row WITHOUT opening any drawer/dialog.
- [x] 4.2 Implement empty space (map container) click handler: clears `selectedId` via onSelectApartment(null), removes table row highlight; fade-out animation deferred to task 5.x.
- [x] 4.3 Ensure drag/pan events do NOT call the pin click handler via `dragRef` tracking on map container mouse events.
- [ ] 4.4 Implement double-click on selected pin handler: AddApartmentSheet view mode ready (task 6.x done); Leaflet marker event wiring **deferred to `wire-map-interactions` change** — MapMarker elements have no onClick handlers in current code.

## 5. Apartment card fade-out animation

- [x] 5.1 Add CSS keyframes for card fade-out (`opacity: 1 → 0, translateY(0 → 8px)`) to `frontend-v2/src/index.css`.
- [ ] 5.2 Wired apartment selection display — SiteHeader and SectionCards show selected apartment; **pin click handlers (4.4) not yet wired** so fade-out on empty-space deselect cannot be fully verified until wire-map-interactions completes.

## 6. Detail slide-over with view mode

- [x] 6.1 Extend `AddApartmentSheet.tsx` with a third "view" mode alongside existing "create"/"edit".
- [x] 6.2 In view mode: all fields displayed as read-only text with formatted values (rent → $X,XXX currency format via Intl.NumberFormat).
- [x] 6.3 Add secondary-outline "Edit" button near the apartment address header in view mode that triggers inline transition to edit mode.

## 7. POI display layer with clustering

- [ ] 7.1 Implement `<MapMarkerClusterGroup>` wrapper for transit POI dots, passing transit-colored markers into it.
- [ ] 7.2 Render other category POIs (dining, shopping, parks, healthcare) as individual colored circle markers with 2–3 limit per category.
- [ ] 7.3 Implement radius tier state management: default 400m → expand to 800m on plus click → further expand to 1600m. Filter POI list by selected tier at render time.

## 8. POI labels and legend

- [ ] 8.1 Show transit station name labels only at zoom ≥ 14, positioned next to the dot marker.
- [ ] 8.2 Create fixed-position category legend component rendered in bottom-left corner of map container with colored swatches and category names (transit=blue, dining=orange, shopping=purple, parks=green, healthcare=red).

## 9. Map state labels

- [ ] 9.1 Implement "Active" label badge visible by default when no sort/filter is applied to the board. **Currently displays "Selected focus" — this mismatch will be fixed in `wire-map-interactions` change (Task 5).**
- [x] 9.2 Update label to "Filtered view" when sort order or filter criteria change on the board (sync with existing sort/filter state). — Code uses ternary: `mapFocusMode === "selected" ? "Selected focus" : "Filtered view"`.
- [ ] 9.3 Ensure three-state shell alignment policy from stabilize-map-shell-contract spec continues to apply (local preview, no backend snapshot, invalid divergent cache).

## 10. Pin score display fix

- [x] 10.1 Score dial component (`PinScoreDial.tsx`) accepts `score` prop and renders HSL temperature gauge correctly.
- [ ] 10.2 Fix pin score variable reference bug in MapViewport.tsx: change `score={selected ? apartment.score : 0}` to `score={item.score}` so each pin shows its own computed score. **Deferred to `wire-map-interactions` Task 4.**

## 11. CSS and styling polish

- [ ] 11.1 Style the pin score dial wrapper for proper centering within Leaflet marker anchor point.
- [x] 11.2 Ensure POI legend fixed positioning (`poi-legend-fixed` class) does not overlap with map attribution controls.
- [ ] 11.3 Verify all components work correctly in both light and dark themes (shadcn-map handles theme detection automatically).

## 12. UX refinements from pressure test

- [ ] 12.1 Remove decorative badge bar ("Heat map | Transit layer | Pins"); keep only state label ("Active" / "Filtered view") at top-left of map viewport.
- [ ] 12.2 Add "Add to compare" button on floating apartment card overlay — triggers toast notification when compareSelectedIds[] reaches cap of 3 items.
- [ ] 12.3 Consolidate selected address display: remove from SiteHeader and SectionCards bar (SectionCards removed entirely); single source of truth in floating overlay card.
- [ ] 12.4 Ensure empty-space deselect triggers explicit visual feedback — apartment card fade-out animation (opacity transition) plus table row highlight removal.

## Verify

### Hard Requirements (must all pass before archiving)
- [ ] V.1 Run `cd frontend-v2 && npm run build` — verify no TypeScript errors after markerX/markerY replacement with lat/lng.
- [ ] V.2 Run `rtk openspec validate --type change map-viewport-interaction` — all spec requirements must pass.
- [ ] V.3 Execute **all** QA validation tasks in [`qa-validation-tasks.md`](qa-validation-tasks.md) (18 scenarios across 6 phases). **No task may be skipped without documented justification.** UX interaction testing is a hard requirement per spec § Verification Gate.

### QA Validation Tasks
Full Chrome DevTools MCP-based test suite defined in [`qa-validation-tasks.md`](qa-validation-tasks.md):
- Phase 1 — Map Tiles & Pin Rendering: `QA-01` (OSM tiles), `QA-02` (temperature colors), `QA-03` (individual scores)
- Phase 2 — Pin Click & Selection: `QA-04` (single-click select), `QA-05` (empty-space deselect with fade-out), `QA-06` (drag preserve), `QA-07` (double-click view mode), `QA-08` (inline edit transition)
- Phase 3 — POI Display & Clustering: `QA-09` (transit cluster dots), `QA-10` (category limits), `QA-11` (+ radius expansion), `QA-12` (multi-tier 1600m) *(deferred until nearbyPOIs data wired)*
- Phase 4 — Map State Labels & Badges: `QA-13` (Active/Filtered label text), `QA-14` (three-state shell alignment)
- Phase 5 — Compare Affordance & UX: `QA-15` (map-path compare button, also tested in wire-map-interactions), `QA-16` (dark theme rendering)
- Phase 6 — Verification Gate Summary: `QA-17` (build check), `QA-18` (OpenSpec validation)
