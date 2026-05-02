# Interactive map view architecture

This document describes the frontend map surface that consumes the lean map DTO and renders it with Leaflet.

The map is an interaction and rendering layer only.
It does not own apartment persistence or reconstruct spatial data.
Tile caching is provided by map-foundation and is not owned by this view.

## Map surface model

```mermaid
flowchart TD
  A[GET /api/map-data] --> B[useMapData]
  B --> C[AppShell and drawer callbacks]
  C --> D[MapTab]
  D --> E[Leaflet renderers]
```

### Layer responsibilities

| Layer | Responsibility |
|---|---|
| Data hook layer | Read the current snapshot from browser IndexedDB, bootstrap from the backend on miss, and handle fallback behavior |
| Shell layer | Own the drawer and tab state |
| Map surface | Own mode toggles, POI toggles, viewport filtering, and auto-fit |
| Leaf renderers | Stay props-only |

## Hook topology

```mermaid
flowchart TD
  A[MapTab] --> B[::useMapData]
  A --> C[useMapState]
  A --> D[useLeafletMap]
  A --> E[renderers]
  E --> F[ApartmentPins]
  E --> G[RouteLayer]
  E --> H[PoiLayer]
  E --> I[MapControlPanel]
```

### `useMapData()`

- reads the current snapshot from browser IndexedDB first
- fetches `GET /api/map-data` only on cache miss or explicit refresh
- falls back to demo pins when no cached snapshot and no backend data are available
- exposes the data source to the map surface

### `useMapState()`

- owns Territory / Neighborhood / Street mode
- owns POI category toggles
- owns map-only loading/banner state

### `useLeafletMap()`

- initializes once
- fits bounds on first open
- invalidates size when shown again
- coordinates viewport filtering and debounce

## Renderer contracts

| Renderer | Inputs | Output |
|---|---|---|
| `MapControlPanel` | mode, POI toggles, loading state, not-shown count | mode changes, toggle changes, refresh, reset view |
| `ApartmentPins` | apartment coordinates, freshness color, selected/open state, display mode | pin click → `onOpenDrawer(apartmentId)` |
| `RouteLayer` | commute minutes, route polyline, detail mode, freshness context | render only |
| `PoiLayer` | POI points, active categories, viewport bounds, current detail mode | render only |

## Interaction flows

### Open the map tab

```mermaid
sequenceDiagram
  participant User as tab click
  participant Shell as AppShell
  participant Data as useMapData()
  participant Leaflet as Leaflet runtime

  User->>Shell: select Map
  Shell->>Data: render MapTab
  Data->>Data: load current snapshot
  Data->>Data: fetch backend data only on cache miss
  Data-->>Shell: data ready
  Shell->>Leaflet: initialize and fit bounds
```

### Click a pin

```mermaid
sequenceDiagram
  participant Pin as ApartmentPins
  participant Shell as AppShell
  participant Drawer as ApartmentDrawer

  Pin->>Shell: onOpenDrawer('edit', apartmentId)
  Shell->>Drawer: shared drawer opens
```

### Change detail mode

```mermaid
sequenceDiagram
  participant Control as MapControlPanel
  participant State as useMapState()
  participant Layers as RouteLayer and PoiLayer

  Control->>State: toggle mode
  State->>Layers: rerender
```

### Toggle POI layers

```mermaid
sequenceDiagram
  participant Control as MapControlPanel
  participant State as useMapState()
  participant Layer as PoiLayer

  Control->>State: toggle POI category
  State->>Layer: rerender filtered points
```

## Failure behavior

- map-data fetch fails → keep the cached current snapshot when present; otherwise show demo pins only and let the shell banner explain the fallback
- coordinates missing → omit the pin and increment the not-shown count
- route missing → show the commute fallback or nothing, depending on commute minutes
- POIs missing → render the map without dots; toggles remain available

## Visual decisions

| Decision | Why |
|---|---|
| Leaflet over MapLibre | Smaller, simpler, and OSM-native |
| Three explicit detail modes | Territory, Neighborhood, Street |
| Freshness borders | Green/yellow/red/gray based on the oldest data point |
| Custom divIcon pins | Size changes with detail mode |
| Category-colored POIs | Easier scanning at a glance |
| Single-color routes | The route is traced back to the pin instead of color-coded |
| Keep the map mounted | Preserve state between tab switches |

## Performance decisions

- browser IndexedDB mirrors only the current snapshot; tile caching comes from map-foundation
- viewport filtering with debounce
- keep the hidden map mounted instead of recreating the Leaflet tree on every tab switch

## Snapshot policy

- Browser IndexedDB stores only the current snapshot.
- The backend DB remains canonical.
- Explicit refresh replaces the current browser snapshot.
- No TTL-based invalidation is required.

## Frontend-facing contracts

### `ApartmentPins` input

- `id`
- `addressInput`
- `latitude`
- `longitude`
- `finalDecisionScore`
- freshness timestamps / derived border color

### `RouteLayer` input

- `commuteMinutes`
- `routePolyline`
- `detailMode`
- freshness context

### `PoiLayer` input

- `poiPoints[]`
- active categories
- viewport bounds
- current detail mode

### `MapControlPanel` input

- `mode`
- `poiToggles`
- `loading`
- `notShownCount`

## File map

- `frontend/src/hooks/useMapData.ts` — current snapshot hydration and fallback
- `frontend/src/hooks/useMapState.ts` — map-only UI state
- `frontend/src/hooks/useLeafletMap.ts` — Leaflet lifecycle helpers
- `frontend/src/components/MapTab.tsx` — map surface composition
- `frontend/src/components/...` — pins, layers, and controls
