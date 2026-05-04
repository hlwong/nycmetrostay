## Context

This change is the foundation for the interactive map view (Change C). It has two concerns:

1. **Coordinates gap:** The backend `Apartment` model already stores `latitude` and `longitude` as `float64`. The API serializes them in JSON wrapped in `{ data: ... }` envelope (via `jsonResponse()` since initial commit). The frontend-v2 already expects and parses this envelope format. The only gap: the frontend-v2 `Apartment` interface has no `latitude`/`longitude` fields — so even when the API is reachable, the coordinate fields are silently dropped during JSON parsing.

2. **Map infrastructure:** The map component needs Leaflet installed, drawer state lifted to App level (so map can open the drawer too), and tab navigation between Board and Map. These are structural changes that don't depend on the map component itself.

## Goals / Non-Goals

**Goals:**
- Frontend-v2 `Apartment` type includes `latitude` and `longitude` as nullable numbers
- Coordinates flow from backend API response through to frontend-v2 state
- Demo data includes realistic NYC coordinates
- Map infrastructure prep: drawer lifting, Leaflet deps/CSS, tab navigation

**Non-Goals:**
- No new API endpoints
- No map rendering (handled by Change C)
- No tile caching (handled by Change B)

## Decisions

**Decision: nullable `number | null`, not `number`**
- Backend uses `0` as sentinel for "not geocoded yet". Frontend-v2 treats `0` as `null` for display, so the type allows `null` for clarity.
- Alternatives considered: always `number` (matches backend), `GeoPoint` struct (overkill for two fields).

**Decision: no transformation layer**
- Fields pass through raw from API. No coordinate system conversion, no clustering, no projection. That belongs in the map view (Change C).

**Decision: Leaflet over MapLibre** (moved from Change C)
- Leaflet: 50kb, simple API, mature tile cache ecosystem, OSM-native
- MapLibre: 250kb, vector tiles, 3D — powerful but overkill for point markers + polylines

**Decision: Tab navigation, not side-by-side layout** (moved from Change C)
- Map and board are distinct mental models — exploration vs comparison
- Tab keeps each view full-screen, no split-pane complexity

**Decision: Lift drawer state to App level** (moved from Change C)
- Currently `useDrawer` is called inside `App` but drawer is only triggered by Board
- MapTab needs to call `openDrawer()` too, so `openDrawer`/`closeDrawer` passed to both
- Drawer renders at App level (outside tab content) so it overlays whichever tab is active

**Decision: Leaflet.TileLayer with idb-keyval for tile caching** (moved from Change C)
- Tiles cached in IndexedDB as user pans/zooms
- No initial bulk download — small footprint, tiles accumulate naturally
- `idb-keyval` for simple async storage, no complex schema
- Alternatives considered: `leaflet-tilelayer-ambient` (ServiceWorker, more complex setup), browser cache alone (not persistent across sessions)
- This change is the sole owner of tile-cache implementation; `interactive-map-view` only consumes the cached layer and verifies it in tests.

## Layered frontend-v2 architecture

This change documents the full frontend-v2 layering model so the board and future map can coexist without turning `App.tsx` back into a monolith.

```
Layer 0: transport / persistence
  api.ts, browser IndexedDB snapshot cache, backend /api/*
        ↓
Layer 1: shared app hooks
  useApartments, usePreferences, useDrawer, useAppState
        ↓
Layer 2: shell / orchestration
  AppShell (active tab, header, banners, drawer host)
        ↓
Layer 3: board surface
  BoardTab (filters, sort, selection, comparison grid)
        ↓
Layer 4: map surface
  MapTab (Leaflet lifecycle, layers, pin interaction)
        ↓
Layer 5: leaf components
  ApartmentDrawer, PreferencesPanel, ComparisonRow, CellRenderers
```

### Layer 0 — transport / persistence

This layer knows how to talk to the backend or local snapshot storage, but it does not know anything about board vs map UI.

- `frontend-v2/src/api.ts` loads/saves apartments and preferences
- It already understands the `{ data: ... }` envelope
- Fallback state is persisted to browser IndexedDB when the API is unavailable
- Reads are cache-first: browser IndexedDB is consulted before any API call, and API access is reserved for explicit refresh operations or cache misses
- This change also owns the Leaflet tile cache; the map view consumes cached tiles but does not implement tile storage
- This is the only layer that should be aware of `fetch`, IndexedDB, or response-envelope parsing

### Layer 1 — shared app hooks

These hooks hold data or cross-cutting state that both tabs need.

- `useApartments()` owns apartment records, loading/saving flags, and refresh actions
- `usePreferences()` owns persisted scoring/search preferences and does not trigger implicit apartment reloads
- `useDrawer()` owns drawer open/close state and selected apartment identity
- `useAppState()` owns flash banners and error banners

Current note: `refreshDomains` is still split between board-adjacent hooks in the live code. The refactor should centralize it so refresh configuration does not depend on which tab is mounted.

### Layer 2 — shell / orchestration

The shell is responsible for composing the app, not for doing board or map work itself.

- Renders the app header and tab bar
- Owns the active tab state
- Hosts global flash/error banners
- Renders the drawer once, outside tab content, so it overlays whichever tab is active
- Passes `openDrawer` / `closeDrawer` to both BoardTab and MapTab

### Layer 3 — board surface

This is the comparison workbench.

- Filters, sort dimension, and row selection live here or in a board-specific hook
- Board-only refresh actions remain board-local
- `PreferencesPanel` belongs here because preferences primarily affect board scoring and comparison
- `ComparisonRow` and `CellRenderers` are board presentation details, not app-shell concerns

### Layer 4 — map surface

This is the spatial exploration surface.

- Owns map mode controls, POI toggles, and map-specific interaction state
- Consumes apartment coordinates and drawer callbacks from the shell
- Opens the same drawer instance as the board when a pin is clicked
- Stays mounted when hidden so Leaflet state and zoom level are preserved between tab switches

### Layer 5 — leaf components

These are pure presentation components.

- `ApartmentDrawer` should remain reusable and oblivious to tabs
- `PreferencesPanel` should stay focused on preferences UI, not data loading
- `ComparisonRow` and `CellRenderers` should render from props only
- Any future `TabBar`, `MapControls`, or `MapLegend` components should remain leaf-level and receive all state through props

## State ownership

- **AppShell:** apartments, preferences, drawer, active tab, banners
- **BoardTab:** filters, sort, selection, board refresh actions
- **MapTab:** map mode, POI toggles, map interaction state
- **Leaf components:** render-only; no app state

## Mounting strategy

- Keep both tabs mounted and hide the inactive one instead of unmounting it
- This preserves Leaflet state, zoom level, and cached layers when switching tabs
- The App-level drawer stays visible across tab switches because it renders outside the tab content

## Prop flow

```
AppShell
├─ BoardTab(apartments, preferences, openDrawer, refresh handlers, board state)
└─ MapTab(apartments, preferences, openDrawer, map state)
```

## Proposed component contracts

These are the stable boundaries the refactor should aim for. The exact hook composition inside each component can vary, but the props should stay small and intention-revealing.

```ts
type AppShellProps = {
  initialApartments?: Apartment[]
  initialSource?: DataSource
}

type BoardTabProps = {
  apartments: Apartment[]
  dataSource: DataSource
  loading: boolean
  saving: boolean
  preferences: Preferences
  refreshDomains: RefreshDomain[]
  onRefreshSelected: (apartmentIds: number[]) => Promise<void>
  onRefreshVisible: (apartmentIds: number[]) => Promise<void>
  onSavePreferences: (next: Preferences) => Promise<void>
  onOpenDrawer: (mode: DrawerMode, apartmentId?: number) => void
}

type MapTabProps = {
  apartments: Apartment[]
  dataSource: DataSource
  loading: boolean
  preferences: Preferences
  onOpenDrawer: (mode: DrawerMode, apartmentId?: number) => void
}
```

## Cross-layer event flows

### Save apartment

```
BoardTab → AppShell handler → useApartments.saveApartment → api.ts → backend DB/browser IndexedDB
   ↓                                                        ↓
closeDrawer()                                         update apartments state
```

### Refresh apartments

```
BoardTab refresh control → AppShell handler → useApartments.handleRefresh
   ↓                                             ↓
refreshDomains snapshot                       api.ts refresh call
   ↓                                             ↓
flash/error state                         apartments state update
```

### Open apartment from map

```
MapTab pin click → openDrawer('edit', apartmentId) → useDrawer state → ApartmentDrawer
```

### Banner/error handling

```
api failure → useApartments / usePreferences catch → useAppState errorState → shell banner
```

## Practical boundary notes

- `BoardTab` owns comparison-board concerns: filters, sorting, row selection, and the default comparison grid.
- `MapTab` owns map-only concerns: mode toggles, POI toggles, viewport-aware rendering, and apartment pin interaction.
- `AppShell` remains the only component allowed to render the drawer and global banners.
- `refreshDomains` should be centralized rather than duplicated across board-specific hooks, so the selected domains stay consistent regardless of which tab is active.

### Hook topology by layer

The shell-split is only the top level. Inside each surface, the hooks should also stay narrowly scoped so the UI remains readable.

```
AppShell
├─ useApartments()
├─ usePreferences()
├─ useDrawer()
├─ useAppState()
├─ activeTab
├─ BoardTab
│  ├─ useFilters() or a future board-specific wrapper
│  ├─ comparison actions
│  └─ comparison rendering
└─ MapTab
   ├─ useMapData()
   ├─ useMapState()
   └─ Leaflet lifecycle
```

### Board-side hook layer

- `useFilters()` currently owns sort, selection, and board filtering.
- The refactor should keep those as board concerns, but move refresh-domain selection out of board-only state.
- A future `useBoardState()` wrapper could combine filters, sort, selection, and board-local UI flags without exposing any map behavior.
- `PreferencesPanel` should stay a leaf component driven by shell-owned preferences, not by its own parallel data source.

### Map-side hook layer

- `useMapData()` will fetch the lean map DTO and handle demo fallback pins when the map endpoint is unavailable.
- `useMapState()` should own map-only view state such as detail mode, POI toggles, and refresh/loading flags.
- Leaflet-specific concerns like bounds fitting, layer invalidation, and viewport filtering should stay inside the map surface or a dedicated `useLeafletMap` helper.
- Map-specific callbacks should emit upward only through `onOpenDrawer`; the map should not mutate apartment records directly.

### Leaf components

`ApartmentDrawer`, `PreferencesPanel`, `ComparisonRow`, and `CellRenderers` stay presentation-only. They should take props, emit callbacks, and avoid importing shell state hooks or transport helpers.

### Current code mapping / drift

Current overlaps to remove:

- `App.tsx` mixes shell, board, and leaf concerns
- `useApartments.ts` handles apartment state plus refresh execution
- `useFilters.ts` duplicates refresh-domain state
- `usePreferences.ts` mixes persistence with reload behavior
- `components/*` already contains the leaf-only pieces

Refactor goal: keep shell/orchestration in `AppShell`, data persistence in hooks, and rendering in leaf components.

### Failure and retry flows

The shell also owns how errors surface and how retries move back through the stack.

#### Apartment load fails

```
AppShell mount
  ↓ useApartments() tries loadApartments()
api.ts fetch fails
  ↓
loadFallbackApartments() returns demo/browser IndexedDB data
  ↓
AppShell displays demo source mode banner
```

#### Apartment save fails

```
ApartmentDrawer save click
  ↓ AppShell handler
useApartments.handleSaveApartment()
  ↓ saveApartment() throws / falls back
errorState set on AppShell
  ↓
drawer stays open with draft intact
```

#### Preferences save fails

```
PreferencesPanel save click
  ↓ AppShell wrapper
usePreferences.handleSavePreferences()
  ↓ savePreferences() or apartment reload fails
errorState set on AppShell
  ↓
preferences remain editable without losing draft
```

#### Refresh fails

```
BoardTab refresh click
  ↓ AppShell handler
useApartments.handleRefresh()
  ↓ refreshApartments() fails or returns partial results
errorState or flash banner set on AppShell
  ↓
user can retry the same refresh without rebuilding state
```

### End-to-end frontend-v2 flows

These sequence sketches document how state should move through the layers after the shell split.

#### Save apartment from the drawer

```
ApartmentDrawer
  ↓ onSave(draft, isNew)
AppShell handler
  ↓ normalize + saveApartment()
useApartments.handleSaveApartment()
  ↓ fetch /api/apartments or fallback storage
api.ts transport
  ↓
backend DB / browser IndexedDB response
  ↓
useApartments updates apartment list
  ↓
AppShell closes drawer + shows flash banner
```

#### Refresh selected apartments from the board

```
BoardTab refresh button
  ↓ onRefreshSelected(selectedIds)
AppShell handler
  ↓ snapshot refreshDomains
useApartments.handleRefresh()
  ↓ refreshApartments(ids, domains)
api.ts transport
  ↓
backend DB / browser IndexedDB refresh result
  ↓
useApartments merges successful apartments
  ↓
AppShell shows success or error banner
```

#### Save preferences

```
PreferencesPanel
  ↓ onSave(nextPreferences)
AppShell wrapper
  ↓ usePreferences.handleSavePreferences()
api.ts savePreferences()
  ↓ reload apartments after save
useApartments reloads current dataset
  ↓
AppShell updates source + banner
```

#### Open apartment from map

```
MapTab pin click
  ↓ onOpenDrawer('edit', apartmentId)
AppShell drawer state
  ↓ activeDrawerApartment lookup
ApartmentDrawer
```

#### Switch tabs without losing the drawer

```
Header tab click
  ↓ activeTab changes
AppShell rerenders BoardTab or MapTab
  ↓ drawer remains mounted outside tab subtree
ApartmentDrawer stays visible
```

### Leaf component contracts

The leaf layer should stay dumb: it receives props, emits callbacks, and never talks directly to transport or shell state.

#### `ApartmentDrawer`

- **Inputs:** `apartment`, `busy`, `mode`, `onClose`, `onRefresh`, `onSave`
- **Owns:** local draft state only
- **Emits:** save request, per-apartment refresh request, close request
- **Does not own:** apartment persistence, flash banners, tab state, transport

#### `PreferencesPanel`

- **Inputs:** `preferences`, `onSave`
- **Owns:** local draft state and save spinner only
- **Emits:** updated preferences object
- **Does not own:** preferences loading, apartment reload, source switching

#### `ComparisonRow` and `CellRenderers`

- **Inputs:** apartment list, row id, POI radius, commute scenario
- **Owns:** no app state
- **Emits:** nothing; render-only
- **Does not own:** sorting, filtering, selection, drawer state

#### Future map leaf components

- `MapControlPanel` should own no map data, only call upward with mode/toggle changes.
- `ApartmentPins`, `RouteLayer`, and `PoiLayer` should remain render-only and receive derived map data from `MapTab`.
- If a future `TabBar` is introduced, it should only receive `activeTab` and `onChangeTab`.

## Pressure-test notes

- Keep the tile-cache package naming consistent. This change treats `idb-keyval` as the concrete IndexedDB helper; `idb` was only shorthand in earlier notes.
- This change only owns shell/infrastructure concerns. Map-specific POI category fidelity and freshness semantics belong to the later data-retention and map-view changes.
- Frontend-v2 latitude/longitude fields are a prerequisite for the map stack, but the shell itself should not define or transform them.

## Rollout checklist

### 1) Implementation sequence

- [ ] P0 — clarify seams
  - POI category model
  - freshness rule
  - tile-cache package choice
  - map refresh surface (`map_data`)
- [ ] P1 — backend retention/API
  - models
  - store migrations and query helpers
  - provider retention for POIs and route polyline
  - `GET /api/map-data`
- [ ] P2 — frontend-v2 shell/data
  - types
  - API client
  - tab shell and drawer wiring
  - map data hook
- [ ] P3 — map UI
  - `MapTab`
  - pins, routes, POIs
  - controls and refresh button
  - pin click → shared drawer
- [ ] P4 — hardening
  - drawer focus/backdrop correctness
  - error banner semantics
  - browser verification
  - spec drift cleanup

### 2) Spec drift checklist

- [ ] Backend retains spatial facts instead of discarding them after scoring.
- [ ] Frontend-v2 consumes the lean `GET /api/map-data` DTO instead of the full board record.
- [ ] Map POI categories stay distinct where the board classifier may still collapse them.
- [ ] One canonical freshness helper is used for pin border age.
- [ ] The map refresh flow is expressed as `map_data` end-to-end.
- [ ] Tile-cache terminology stays consistent (`idb-keyval`).

If any item above is unresolved, stop and reconcile the affected spec or design before implementing.

## Risks / Trade-offs

- [Risk] Demo data coordinates are approximations, not exact addresses. → Acceptable for visual testing.
- [Risk] IndexedDB tile cache grows unbounded. → Mitigated: cap at 5000 tiles, LRU eviction via `idb-keyval` size check.

## Migration Plan

No migration. Purely additive type fields. Frontend-v2 hot reload picks up the change immediately.

## Cross-change summary

See `docs/architecture/map-stack.md` for the full stack narrative.

In short:
- `map-foundation` prepares the shell and drawer model
- `store-map-data` preserves the spatial facts and emits a lean DTO
- `interactive-map-view` renders that DTO through Leaflet and shared drawer callbacks

The stack should feel like two views over one apartment truth: the board explains ranking; the map explains geography.

## Open Questions

None.
