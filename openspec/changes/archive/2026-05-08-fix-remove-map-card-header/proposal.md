## Why

"Map viewport" CardHeader with title + subtitle (lines 517-522) still renders in MapViewport.tsx — a regression from `fix-ui-layout-spacing` where Card wrapper removal was spec'd but the CardHeader block was left intact. This decorative header wastes ~50px of vertical space.

## What Changes

- Remove the `<CardHeader>` block (title "Map viewport" + subtitle "Interactive map view") from MapViewport.tsx
- Replace outer `<Card>` wrapper with `<div>` — no Card border/shadow/rounded corners
- Replace `<CardContent className="relative min-h-96 flex-1 p-0">` with `<div className="relative flex-1">` — remove `min-h-96` constraint
- Remove unused `Card`, `CardContent`, `CardHeader`, `CardTitle`, `CardDescription` imports

## Capabilities

### Modified Capabilities

- `interactive-map-view`: CardHeader removed — map fills its panel without decorative title/subtitle chrome (as originally spec'd in `fix-ui-layout-spacing`).

## Impact

- **Frontend file**: `MapViewport.tsx` only
- **Removes**: `CardHeader`, `CardTitle`, `CardDescription` imports + ~6 lines JSX
