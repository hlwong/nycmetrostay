## Why

Score appears in 4 places when an apartment is selected: pin dial, popup Badge, table Score column, and map overlay badge. The overlay badge and popup badge are redundant — pin dial + table column already show the score.

## What Changes

- Remove score badge overlay (`<Badge>{score} score</Badge>`) from MapViewport top-right
- Remove score badge from MapPopup (`<Badge variant="secondary">{searchFitScore}</Badge>` next to commute text)

## Capabilities

### Modified Capabilities

- `interactive-map-view`: Score badge overlay removed from map surface. Score remains visible via pin dial, popup, and table column.

## Impact

- **Frontend file**: `MapViewport.tsx` only
- **Removes**: 1 `<div>` + `<Badge>` element (~3 lines)
