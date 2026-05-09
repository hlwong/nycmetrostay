## Why

`fill-foreground` Tailwind class is applied to SVG overlay elements (polylines, polygons, rectangles) in `ui/map.tsx`. In dark theme this resolves to `oklch(0.985 0.001 106.423)` — near-white. CSS specificity overrides inline `fill="none"` attributes, causing white patches that obscure map tiles. Most visible on route polylines which should have no fill.

## What Changes

- Replace `fill-foreground` with `fill-none` for all SVG overlay elements in `ui/map.tsx`:
  - MapPolyline (line 668) — main issue, route lines showing white fill
  - MapCircle (line 597), MapCircleMarker (line 600) — circle overlays
  - Polygon options (lines 638, 653) — shape overlays
  - MapRectangle (line 683) — rectangle overlays
  - MapMarkerClusterGroup polygon options (line 698) — cluster outlines
- Keep `fill-foreground` on line 760 (diamond icon for marker pins — intentional)

## Capabilities

### Modified Capabilities

- `interactive-map-view`: SVG overlay elements no longer obscure map tiles with white fills in dark theme.

## Impact

- **Frontend file**: `ui/map.tsx` only
- **No API, backend, or database changes**
