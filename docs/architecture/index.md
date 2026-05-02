# Architecture index

Landing page for the map architecture docs.

## Reading order

1. [`map-stack.md`](./map-stack.md) — big-picture overview
2. [`map-foundation.md`](./map-foundation.md) — frontend shell and tab architecture
3. [`map-data-storage.md`](./map-data-storage.md) — backend spatial retention and DTO contract
4. [`interactive-map-view.md`](./interactive-map-view.md) — Leaflet rendering and interaction layer
5. [`map-stack-review-checklist.md`](./map-stack-review-checklist.md) — pre-merge pressure checklist

## At a glance

```mermaid
flowchart TD
  A[map architecture docs] --> B[map-stack.md]
  B --> C[map-foundation.md]
  B --> D[map-data-storage.md]
  B --> E[interactive-map-view.md]
  B --> F[map-stack-review-checklist.md]
```

- **map-foundation** prepares the shell so the workbench hosts both the board and the map.
- **map-data-storage** preserves the spatial facts that would otherwise be discarded.
- **interactive-map-view** turns the lean DTO into visible pins, routes, and POI layers.

## Principle

The board explains ranking.
The map explains geography.
Both stay wired to the same apartment truth.
