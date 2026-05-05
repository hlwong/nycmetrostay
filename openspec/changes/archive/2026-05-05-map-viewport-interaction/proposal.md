## Why

The current map tab has several undefined interaction behaviors and visual gaps that need resolution before further POI polish or backend integration:

1. Pins use fake `markerX`/`markerY` percentage positions with a grid background instead of real lat/lng coordinates on an actual tile layer.
2. Pin click behavior opens the drawer immediately — no browsing-first model where users can scan multiple apartments without committing to detail views.
3. No visual distinction between selected and unselected pins beyond subtle highlights.
4. POI dots appear as unlabeled colored dots without clustering, radius expansion controls, or category legends.
5. The apartment selection card overlay has no fade-out behavior when deselected (e.g., clicking empty map space).

This change defines the complete map viewport interaction model and replaces percentage-positioned pins with a proper Leaflet-based tile layer, while introducing score dials, POI clustering, radius expansion, and detail slide-over integration.

## What Changes

### Pin Content & Visuals
- Replace fake `markerX`/`markerY` percentages with real lat/lng coordinates on an OSM tile layer via shadcn-map (Leaflet + React Leaflet).
- Score dials rendered as animated circular progress gauges using HSL temperature color scale (red at score=0 → green at score=100, hue = score/100 × 120).
- Address text visible only at zoom > 12; below that, pins show score-only to avoid overlap.

### Interaction Model (Browsing-First)
- Single click on pin: selects the apartment and highlights the corresponding table row WITHOUT opening a drawer/dialog immediately.
- Drag/pan map actions preserve selection state — no mutation of `selectedId`.
- Clicking empty map space deselects current selection; the selected apartment card overlay fades out (opacity transition).

### Detail Trigger
- Double-click or Enter key on selected/focused pin opens `AddApartmentSheet` in "view" mode (read-only slide-over panel from the right).
- The sheet includes an inline "Edit" button that transitions mounted view → edit mode without closing/reopening.

> **Note:** POI display, clustering, radius tiers, transit labels, and category legend are split out into a separate `poi-visualization-layer` change. The `PinScoreDial` component includes the plus (+) indicator overlay visual for future POI radius expansion, but the wiring belongs to that follow-up change.

### Map State Labels
- "Active" (default view) / "Filtered view" (when sort/filter applied). Sort changes DO change label to "Filtered view".
- Three-state shell alignment policy belongs to `stabilize-map-shell-contract` change (local preview, no backend snapshot, invalid divergent cache).

## UX Pressure Test Findings
- Decorative badge bar ("Heat map" / "Transit layer") creates false expectations — badges suggest functional toggles that don't exist. **Decision:** remove decorative badges; keep only the state label ("Active" / "Filtered view").
- Selected apartment address displayed redundantly across SiteHeader, SectionCards, and embedded card overlay. **Decision:** consolidate to single source of truth in the floating overlay card; SiteHeader shows count-only.
- No visual affordance for empty-space deselect — users have no indication that clicking map background clears selection. **Decision:** implement subtle fade-out animation on card (opacity transition) as explicit feedback.
- Compare workflow only accessible via table checkboxes. **Decision:** add "Add to compare" button on the selected apartment card overlay for map-path discoverability.

## Non-goals
- No Google Maps JavaScript SDK migration — using Leaflet + OSM tiles only.
- No real-time transit tracking or live GTFS data.
- No map-based search (e.g., "find apartments near this location").
- No new backend schema columns for POI display — reusing existing timestamps.
- No route animation or step-by-step directions on the map.
- No tile-cache implementation (belongs to map-foundation change).

## Capabilities

### New Capabilities
- `map-viewport-interaction`: defines browsing-first pin selection, score dial visualization, POI clustering with radius tiers, and detail slide-over integration from map pins.

### Modified Capabilities
- None.

## Impact

- `frontend-v2/src/components/ui/animated-circular-progress-bar.tsx` — new component for score temperature gauge.
- `frontend-v2/src/components/ui/map.tsx` — shadcn-map Leaflet wrapper (installed, replaces percentage-positioned overlay).
- `frontend-v2/src/App.tsx` — update pin click handling (select-only vs open-drawer), empty space click (deselect), double-click/Enter (open AddApartmentSheet view mode), viewport state tracking for labels.
- `frontend-v2/src/components/map/MapViewport.tsx` — new Leaflet-based map component with OSM tiles, pin markers, and popup.
- `frontend-v2/src/components/map/PinScoreDial.tsx` — new score dial pin component (Badge-based with temperature color scale).
- `frontend-v2/src/components/workspace/AddApartmentSheet.tsx` — add "view" mode alongside existing "create"/"edit" modes; inline transition via "Edit" button.
- `frontend-v2/src/index.css` — Leaflet CSS import, apartment card fade-out animation styles.
- `frontend-v2/src/types.ts` — consolidate apartment types; replace `markerX`/`markerY` with real `lat`/`lng` coordinates.

**Local dev:** Frontend-v2 runs in a separate terminal with `cd frontend-v2 && npm run dev` (Vite on localhost:5173, proxies /api → localhost:8000). Backend runs in Docker (`docker compose up -d backend`). Both can be developed independently with hot reload on the frontend-v2 side.
