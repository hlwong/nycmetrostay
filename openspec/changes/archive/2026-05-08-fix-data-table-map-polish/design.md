## Context

5 small issues across DataTable toolbar and MapViewport. All are single-position CSS/attribute changes or one-line JS fixes.

## Goals / Non-Goals

**Goals:** Restore Compare button, fix score badge overlap, auto-zoom for POIs, remove duplicate address, hide confusing Actions column.

**Non-Goals:** Changing compare workflow, modifying zoom behavior beyond the threshold, changing POI fetch logic.

## Decisions

### D1: Compare button — restore using ButtonGroup for action buttons

The `onCompare` prop is destructured as `_onCompare` (unused). Add a `Compare` button in the toolbar right action group. Wrap Compare, Add, and Edit buttons in a `<ButtonGroup>` for a joined segmented control appearance — shared borders, no gaps between related actions. Compare button disabled when `canCompare` is false.

```
[0/3 compared] [Columns ▼]   [Compare | Add | Edit]
                               └── ButtonGroup ──┘
```

### D2: Score badge → top-right

Zoom ± controls are at `top-3 left-3`. Score badge at `top-3 left-3` overlaps. Move score badge to `top-3 right-3` — no competing controls there.

### D3: Auto-zoom ≥13 on apartment select

In `MapCenterController`, change `map.flyTo(..., map.getZoom(), ...)` to `map.flyTo(..., Math.max(map.getZoom(), 13), ...)`. This ensures zoom is at least 13 when flying to a selected apartment, which triggers `shouldShowLegend` (requires `currentZoom >= 13`).

### D4: Remove duplicate selectedAddress

The `selectedAddress` text span in the toolbar badges (alongside `[Listings: N] [Median: $X] [Best: Y]`) shows the same info as the map popup. Remove the `selectedAddress` prop and rendering — keep only listings, median rent, and best score badges.

### D5: Hide Actions column from Columns dropdown

The "Actions" checkbox in the Columns dropdown controls the per-row refresh button column. Users don't understand what it does. Remove `column.id === "actions"` from the filter in the column visibility dropdown so it's hidden by default and not toggleable.

## Risks / Trade-offs

- **D3:** Auto-zoom to 13 may feel aggressive if user was zoomed out. Mitigation: `Math.max` preserves user's zoom if already ≥13, only boosts if below threshold.
- **D5:** Users lose the ability to hide the refresh button column. Mitigation: the refresh button is minimal (16px icon) and useful — no reason to hide it.
