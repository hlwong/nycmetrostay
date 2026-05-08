## Why

The map/table panel split doesn't respect the 60/40 ratio despite `defaultSize` being set. The uncontrolled `defaultSize` mode allows flex children to override the ratio. Additionally, `maxSize={75}` prevents users from expanding the map panel freely, and the panel sizing reverted to uncontrolled mode after earlier fixes.

## What Changes

- Revert `size` → `defaultSize` on both ResizablePanels (react-resizable-panels v4 has no `size` prop)
- Add `autoSaveId="main-split"` to ResizablePanelGroup for layout persistence
- Add `onLayout` callback to PanelGroup to track sizes (valid in v4)
- Remove `maxSize={75}` constraint — user can expand map to near-full height
- Keep `minSize={20}` as a soft minimum guard on both panels

## Capabilities

### Modified Capabilities

- `resizable-panel-responsive`: ResizablePanels use controlled `size` mode for consistent ratio rendering. Maximum size constraint removed.

## Impact

- **Frontend file**: `App.tsx` only
- **No API, backend, or database changes**
