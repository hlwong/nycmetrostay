# Architecture docs

Architecture notes for the map stack and observability stack.

## Start here

- [`index.md`](./index.md) — landing page
- [`map-stack.md`](./map-stack.md) — canonical overview of the full stack
- [`map-foundation.md`](./map-foundation.md) — frontend shell, drawer ownership, and tab navigation
- [`map-data-storage.md`](./map-data-storage.md) — backend spatial retention and DTO contract
- [`interactive-map-view.md`](./interactive-map-view.md) — Leaflet rendering, pins, POIs, and routes
- [`map-stack-review-checklist.md`](./map-stack-review-checklist.md) — pre-merge pressure checklist
- [`observability-stack.md`](./observability-stack.md) — operational metrics, logs, and optional Grafana

## Mental model

```mermaid
flowchart TD
  A[providers / overpass / directions] --> B[backend store + DTO]
  B --> C[frontend shell]
  C --> D[board tab / map tab]
  D --> E[leaf renderers]
```

The board explains ranking.
The map explains geography.
Both stay wired to the same apartment truth.
