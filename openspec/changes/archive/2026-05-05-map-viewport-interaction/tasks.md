## 1. Type updates and data model migration

- [x] 1.1 Replace `markerX`/`markerY` string fields with real `lat`/`lng` number fields in the Apartment type definition (`frontend-v2/src/App.tsx` inline type → now shared `@/types` module).
- [x] 1.2 Add `NearbyPOI` type and `nearbyPOIs?` optional field to Apartment for POI display data (category, name, lat, lng, distanceMeters). Type defined in `MapViewport.tsx`; data not yet populated (belongs to `poi-visualization-layer`).
- [x] 1.3 Update all sample/initial apartment data in App.tsx to include real NYC coordinates (40.xx, -73.xx) instead of fake percentage positions.

## 2. Score dial pin component

- [x] 2.1 Create `PinScoreDial` wrapper component that takes `score`, optional `selected` boolean, and renders a colored `Badge` with HSL temperature color mapping — interpolated across red→orange→yellow→green (4-stop scale).
- [x] 2.2 Implement zoom-dependent pin rendering: score-only dial at zoom ≤ 14; dial + truncated address text at zoom > 14.
- [x] 2.3 Add plus (+) badge overlay positioned absolutely at top-right of the dial circle, visible only when additional POI radius tiers are available (zoom ≥ 13). On-click wiring belongs to `poi-visualization-layer`.

## 3. Map viewport migration to shadcn-map

- [x] 3.1 Create new `MapViewport.tsx` component using `<Map>` from shadcn-map with OSM tile layer (`<MapTileLayer />`).
- [x] 3.2 Replace the current percentage-positioned HTML button overlay with real `<MapMarker position={[lat, lng]} icon={<PinScoreDial />}>` for each apartment pin.
- [x] 3.3 Wire viewport change tracking — added `mapZoom` state in App.tsx and `zoom` prop to MapViewport.

## 4. Browsing-first interaction model

- [x] 4.1 Update map pin click handler: single click sets `selectedId` and highlights table row WITHOUT opening any drawer/dialog — using click-timing detection (300ms gap threshold) to distinguish single vs double click.
- [x] 4.2 Implement empty space (map container) click handler: clears `selectedId` via `onSelectApartment(null)`, removes table row highlight.
- [x] 4.3 Ensure drag/pan events do NOT call the pin click handler via `dragRef` tracking on map container mouse events.
- [x] 4.4 Implement double-click on selected pin handler: opens `AddApartmentSheet` in "view" mode via click-timing detection (gap ≤ 300ms → view mode via `onOpenViewMode`). Cleanup timers prevent stale state.

## 5. Apartment card fade-out CSS

- [x] 5.1 Add CSS keyframes for card fade-out (`opacity: 1 → 0, translateY(0 → 8px)`) to `frontend-v2/src/index.css`. Note: the implementation uses Leaflet's native `MapPopup` (auto-dismisses on deselect), so the `apartment-card--faded` CSS class is defined but unused. Keeping for potential custom card overlay in future changes.

## 6. Detail slide-over with view mode

- [x] 6.1 Extend `AddApartmentSheet.tsx` with a third "view" mode alongside existing "create"/"edit".
- [x] 6.2 In view mode: all fields displayed as read-only text with formatted values (rent → $X,XXX currency format via Intl.NumberFormat).
- [x] 6.3 Add secondary-outline "Edit" button near the apartment address header in view mode that triggers inline transition to edit mode — same sheet remains mounted.

## 7. Map state labels

- [x] 7.1 Implement "Active" label badge visible by default when no sort/filter is applied to the board. State tracked via `mapFocusMode` ("selected" / "filtered").
- [x] 7.2 Update label to "Filtered view" when sort order or filter criteria change on the board (sync with existing sort/filter state).

## 8. Pin score display fix

- [x] 8.1 Score dial component (`PinScoreDial.tsx`) accepts `score` prop and renders HSL temperature gauge correctly (4-stop interpolation, not just HSL formula).
- [x] 8.2 Fix pin score variable reference: each pin renders `score={item.score}` (its own computed score) — not `score={selected ? item.score : 0}`.

## 9. CSS and styling polish

- [x] 9.1 Style the pin score dial wrapper for proper centering within Leaflet marker anchor point (`iconAnchor={[16, 16]}`). — Wrapped in explicit `size-8` container; address text positioned absolutely below the badge so the icon anchor always centers the 32×32 badge. Removed dead drag-tracking ref (`isDragging` was set but never read).
- [x] 9.2 Verify all components work correctly in both light and dark themes. All components use Tailwind semantic theme variables (`text-foreground`, `bg-muted`, `bg-primary`, etc.). Only hard-coded color is `text-white` on pin badge (computed HSL background + white text). shadcn-map handles theme detection.

## 10. UX refinements from pressure test

- [x] 10.1 Remove decorative badge bar ("Heat map | Transit layer | Pins"); keep only state label ("Active" / "Filtered view") at top-left of map viewport.
- [x] 10.2 Add "Add to compare" button on selected apartment popup — triggers toast notification when `compareSelectedIds[]` reaches cap of 3 items.
- [x] 10.3 Consolidate selected address display: remove from SiteHeader subtitle; keep listing count only. SiteHeader prop simplified — no longer takes `selectedApartment`.
- [x] 10.4 Fix and verify empty-space deselect. Replaced broken React `onClick` on wrapper div (Leaflet stops DOM propagation) with `MapEmptySpaceHandler` using `useMapEvents({ click })`. **Critical fix during pressure test:** Added `e.propagatedFrom` check — Leaflet propagates click events from markers to the map, so marker clicks were immediately deselecting. The handler now returns early when `propagatedFrom` is set. Also fixed MapPopup fallback rendering: popup only shows when `selectedApartmentId` matches `apartment.id` (no more phantom popup on first apartment after deselect). Flow: Leaflet map click (no propagatedFrom) → onSelectApartment(null) → activeSelectedId null → table row `bg-muted/30` removed. MapPopup auto-dismisses.

## Verify

### Hard Requirements (must all pass before archiving)
- [x] V.1 Run `cd frontend-v2 && npm run build` — verified zero TypeScript errors.
- [x] V.2 Run `rtk openspec validate --type change map-viewport-interaction` — all spec requirements pass.
- [x] V.3 Execute **all** QA validation tasks in [`qa-validation-tasks.md`](qa-validation-tasks.md). See QA summary below.

### QA Validation Tasks
Full Chrome DevTools MCP-based test suite defined in [`qa-validation-tasks.md`](qa-validation-tasks.md):
- Phase 1 — Map Tiles & Pin Rendering: `QA-01` (OSM tiles), `QA-02` (temperature colors), `QA-03` (individual scores)
- Phase 2 — Pin Click & Selection: `QA-04` (single-click select), `QA-05` (empty-space deselect), `QA-06` (drag preserve), `QA-07` (double-click view mode), `QA-08` (inline edit transition)
- Phase 3 — Map State Labels & UX: `QA-09` (Active/Filtered label), `QA-10` (compare button), `QA-11` (dark theme rendering)
- Phase 4 — Verification Gate Summary: `QA-12` (build check), `QA-13` (OpenSpec validation)
