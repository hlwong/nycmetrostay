## Why

The ResizableHandle between MapViewport and DataTable is nearly invisible at 1px height with `bg-border` in dark theme. Users can't see where to drag to resize panels despite the hit area being functional.

## What Changes

- Increase ResizableHandle inner bar height from `h-6` to `h-8` for more visual presence
- Change handle color from `bg-border` (low-opacity) to `bg-muted-foreground/30` for visibility in dark theme
- Add `cursor-row-resize` class to the separator for explicit cursor feedback

## Capabilities

### Modified Capabilities

- `resizable-panel-responsive`: ResizableHandle visual contrast and size improved for discoverability in dark theme.

## Impact

- **Frontend file**: `ui/resizable.tsx` only
- **No behavioral changes** — hit area and drag functionality unchanged
