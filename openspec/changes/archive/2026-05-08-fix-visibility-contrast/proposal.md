## Why

Visibility audit on desktop (1440px) found 5 contrast/readability issues: the map Recenter button blends into OSM tiles, the "0/3 compared" badge has no visual container, unsorted column sort arrows are nearly invisible, pin score dials in the yellow-green range (score ~50–75) have poor white-text contrast, and transit/borough labels are too faint for quick scanning.

## What Changes

- Map Recenter button: add solid dark background fill matching fullscreen button style
- "0/3 compared" badge: add subtle background fill or stronger border for visual boundary
- Sort indicator arrows (unsorted state): increase opacity from 40% to 60%
- Pin score dials: lower lightness in yellow-green interpolation range for better text contrast
- Transit column + borough sub-labels: increase opacity to `muted-foreground/70`

## Capabilities

### New Capabilities

<!-- None — visual polish only. -->

### Modified Capabilities

- `interactive-map-view`: Map Recenter button gains a solid background; pin score dial color interpolation adjusted for better text contrast in the yellow-green range.
- `data-table-action-bar`: "0/3 compared" badge gets a visual container; unsorted sort arrows opacity increased; transit and borough label opacity increased.

## Impact

- **Frontend files**: `MapViewport.tsx`, `PinScoreDial.tsx`, `apartment-data-table.tsx`
- **No API, backend, or database changes**
- **No new dependencies**
