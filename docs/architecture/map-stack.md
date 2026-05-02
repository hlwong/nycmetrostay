# Map stack architecture

This document is the canonical overview for the map-related work in NYC Metro Stay.
It ties together three layers of the system:

- `map-foundation` — frontend shell, drawer ownership, tab navigation, and Leaflet plumbing
- `map-data-storage` — backend spatial retention, DTO assembly, and refresh semantics
- `interactive-map-view` — map UI, Leaflet rendering, pin interaction, and POI/route layers

## One apartment truth

The app presents two views over one dataset:

- the **board** explains *why* an apartment ranks where it does
- the **map** explains *where* that apartment sits in the city

Neither view owns the truth alone.
The backend DB stores the apartment facts and snapshot history, the browser mirrors only the current snapshot in IndexedDB, the frontend shell orchestrates navigation and overlays, and the map surface renders spatial context from a lean DTO.

## Cross-change contract

- `map-foundation` owns the shell, drawer wiring, tab navigation, and the Leaflet tile cache.
- `map-data-storage` owns the canonical backend snapshots, hidden history, and the `map_data` refresh/DTO contract.
- `interactive-map-view` owns rendering and interaction only; it consumes the cached tile layer and current snapshot mirror rather than implementing storage itself.
- Browser IndexedDB stores only the current snapshot mirror.
- The backend DB remains the source of truth.
- `demo` data is bootstrap-only and should not be treated as cached user state.
- The frontend should speak `map_data` as the single map refresh domain.

## Layer model

```mermaid
flowchart TD
  A[providers / overpass / directions] --> B[backend store]
  B --> C[map-data DTO]
  C --> D[frontend shell]
  D --> E[board tab / map tab]
  E --> F[leaf renderers]
```

### Layer responsibilities

| Layer | Responsibility |
|---|---|
| Providers | Fetch and normalize raw spatial data |
| Backend store | Retain facts that would otherwise be discarded |
| API | Expose a map-shaped read model |
| Frontend shell | Own apartments, preferences, drawer state, banners, and active tab |
| Board tab | Explain ranking and comparison |
| Map tab | Explain geography and proximity |
| Leaf renderers | Stay props-only and render the received state |

## End-to-end flows

### Save apartment

```mermaid
sequenceDiagram
  participant Drawer as ApartmentDrawer
  participant Shell as AppShell
  participant ApiClient as api.ts
  participant Backend as backend DB / browser IndexedDB

  Drawer->>Shell: save
  Shell->>ApiClient: saveApartment()
  ApiClient->>Backend: persist request
  Backend-->>ApiClient: response
  ApiClient-->>Shell: updated state
  Shell-->>Drawer: close + banner
```

### Refresh apartments

```mermaid
sequenceDiagram
  participant Board as BoardTab
  participant Shell as AppShell
  participant Refresh as refresh hook
  participant Backend as backend DB / browser IndexedDB

  Board->>Shell: onRefreshSelected(ids)
  Shell->>Refresh: refresh hook
  Refresh->>Backend: persist request
  Backend-->>Refresh: updated apartments
  Refresh-->>Shell: merged apartment state
  Shell-->>Board: banner
```

### Open an apartment from the map

```mermaid
sequenceDiagram
  participant Pin as ApartmentPins
  participant Shell as AppShell
  participant Drawer as ApartmentDrawer

  Pin->>Shell: onOpenDrawer('edit', id)
  Shell->>Drawer: lookup apartment
  Drawer-->>Shell: opens
```

### Read map data

```mermaid
sequenceDiagram
  participant Client as useMapData()
  participant Cache as browser IndexedDB
  participant API as GET /api/map-data
  participant Store as backend DB
  participant Render as MapTab

  Client->>Cache: read current snapshot
  Cache-->>Client: snapshot or miss
  alt cache miss or explicit refresh
    Client->>API: request map data
    API->>Store: store join
    Store-->>API: lean DTO
    API-->>Client: DTO
    Client->>Cache: replace current snapshot
  end
  Client->>Render: render state
```

## Failure behavior

- network fetch fails → keep the cached current snapshot when available; otherwise use fallback data and keep source and provenance visible
- map data is missing → the map renders pins-only or empty states
- coordinates are missing → omit pins and show a not-shown count
- route/POI data is missing → render the map without those layers

## Review checklist

Use [`map-stack-review-checklist.md`](./map-stack-review-checklist.md) before merging changes that touch the map stack.

## Design principles

- **Backend retains facts.**
- **Backend retains facts and hidden snapshot history.**
- **Browser cache mirrors only the current snapshot.**
- **Tile caching is owned by map-foundation.**
- **Frontend shell owns overlays.**
- **Map surface consumes DTOs; it does not reconstruct them.**
- **Board and map remain separate mental models.**
- **Leaf components stay dumb.**

## Source map

- `frontend/src/App.tsx` — shell/orchestration entry point
- `frontend/src/hooks/useApartments.ts` — apartment data and refresh execution
- `frontend/src/hooks/usePreferences.ts` — persisted preferences and reload behavior
- `frontend/src/hooks/useDrawer.ts` — shared drawer state
- `backend/internal/data/store.go` — schema, persistence, queries
- `backend/internal/integrations/providers.go` — provider adapters and refresh orchestration
- `backend/internal/app/server.go` — HTTP routes and envelope responses
