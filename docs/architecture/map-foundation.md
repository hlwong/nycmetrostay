# Map foundation architecture

This document describes the frontend shell layer that lets the workbench host both the comparison board and the map without turning `App.tsx` back into a monolith.

## Purpose

The shell layer owns what is shared between board and map:

- apartments
- preferences
- drawer state
- flash/error banners
- active tab

The board owns comparison logic.
The map owns spatial interaction.
The shell owns the frame around them.

## Shell model

```mermaid
flowchart TD
  A[AppShell] --> B[shared state and services]
  B --> C[apartments]
  B --> D[preferences]
  B --> E[drawer state]
  B --> F[banners]
  A --> G[BoardTab]
  A --> H[MapTab]
  A --> I[ApartmentDrawer]
```

## Shell ownership

| Concern | Owner |
|---|---|
| apartments | AppShell via `useApartments()` |
| preferences | AppShell via `usePreferences()` |
| drawer open/close | AppShell via `useDrawer()` |
| banners | AppShell via `useAppState()` |
| active tab | AppShell |
| board filters / sort / selection | BoardTab or a board-specific hook |
| map mode / toggles | MapTab or a map-specific hook |

## Hook topology

```mermaid
flowchart TD
  A[AppShell] --> B[useApartments()]
  A --> C[usePreferences()]
  A --> D[useDrawer()]
  A --> E[useAppState()]
  A --> F[activeTab]
  A --> G[BoardTab]
  A --> H[MapTab]
  G --> I[board-specific state and actions]
  H --> J[useMapData()]
  H --> K[useMapState()]
  H --> L[useLeafletMap()]
```

### Data hook layer

- `useApartments()` loads and saves apartment records.
- `usePreferences()` loads and saves persistent preferences.
- `useDrawer()` owns the open apartment identity and drawer mode.
- `useAppState()` owns flash and error banners.
- Browser IndexedDB mirrors only the current snapshot for cache-first startup; the backend DB remains canonical.
- This layer also owns the Leaflet tile cache; the interactive map view consumes the cached tiles but does not implement storage.

### Board-side hook layer

- `useFilters()` stays a board concern.
- Refresh-domain selection is not duplicated between hooks.
- A dedicated `useBoardState()` wrapper combines filters, sort, selection, and board-local UI flags.

### Map-side hook layer

- `useMapData()` fetches the lean map DTO and handles demo fallback pins.
- `useMapState()` owns map mode, POI toggles, and map-only loading/banner state.
- `useLeafletMap()` owns initialization, fit bounds, invalidation, and viewport filtering.

## Component contracts

| Component | Inputs | Responsibilities |
|---|---|---|
| `BoardTab` | apartments, preferences, data source, loading/saving flags, refresh handlers, `onOpenDrawer` | filters, sort, selection, board refresh actions, comparison grid |
| `MapTab` | apartments, preferences, data source, loading flag, `onOpenDrawer` | map mode controls, POI toggles, Leaflet lifecycle, pin interaction |
| `ApartmentDrawer` | apartment, busy, mode, close/save/refresh callbacks | local draft state only |
| `PreferencesPanel` | preferences, save callback | local preference draft only |
| `ComparisonRow` / `CellRenderers` | board row inputs | render-only |

### Leaf components

Keep these presentation-only:

- `ApartmentDrawer`
- `PreferencesPanel`
- `ComparisonRow`
- `CellRenderers`
- planned `TabBar`, `MapControls`, `MapLegend`

They take props, emit callbacks, and avoid importing shell state or transport helpers.

## Mounting strategy

Keep both tabs mounted and hide the inactive one.
This preserves Leaflet state, zoom level, and cached layers when switching tabs.
It also allows the shared drawer to remain visible across tab switches.

## Cross-layer flows

| Flow | Path |
|---|---|
| Save apartment | Drawer save → shell handler → save hook → transport → backend DB + browser IndexedDB mirror → state update → banner + close drawer |
| Refresh apartments | Board refresh click → shell handler → refresh hook → transport → updated apartments + mirror snapshot → banner |
| Open apartment from map | Pin click → `openDrawer(id)` → shared drawer |
| Preferences save | Preferences panel → shell wrapper → save hook → transport → refresh active snapshot state |

## Failure and retry flows

- load fail → fallback apartments from browser IndexedDB current snapshot when present, otherwise demo seed, plus a source and provenance banner
- save fail → drawer remains open and the draft stays intact
- preferences save fail → preferences remain editable
- refresh fail → retry the same refresh without rebuilding state

## Current drift to remove

| Current overlap | What to change |
|---|---|
| `App.tsx` | keep shell/orchestration only |
| `useApartments.ts` | keep apartment persistence, not shell logic |
| `useFilters.ts` | stop duplicating refresh-domain state |
| `usePreferences.ts` | separate persistence from reload behavior |

The refactor goal is simple:

- shell/orchestration in `AppShell`
- persistence in hooks
- rendering in leaf components
