## Why

Two redundant UI elements found during visibility audit review: the "Active" / "Filtered view" badge overlaid on the map duplicates the sidebar footer's workspace status display, and the sidebar footer's "Cache-first · Active" text is verbose and unclear compared to a simple "Local Cache" + "Enabled" indicator.

## What Changes

- Remove `mapFocusLabel` badge ("Active" / "Filtered view") from MapViewport overlay — redundant with sidebar footer status
- Add standard Zoom +/- controls to map (top-left)
- Add Locate control to map (bottom-right) for re-centering on selected apartment
- Move Recenter button from top-right to bottom-left (was conflicting with fullscreen button)
- Revise sidebar footer: replace "Cache-first · Active" text with "Local Cache" label + "Enabled" status badge (green, shadcn `variant="default"`)
- Clean up dead `mapFocusMode` state + `setMapFocusMode()` calls from App.tsx

## Capabilities

### New Capabilities

<!-- None. -->

### Modified Capabilities

- `interactive-map-view`: Map focus label badge (top-left overlay showing "Active" / "Filtered view") removed from MapViewport.
- `sidebar-navigation-structure`: Sidebar footer text revised from "Cache-first · Active" to "Local Cache" label + "Enabled" status badge.

## Impact

- **Frontend files**: `MapViewport.tsx` (remove badge), `app-sidebar.tsx` (revise footer), `App.tsx` (remove `mapFocusLabel` prop)
- **No API, backend, or database changes**
- **Removes**: `mapFocusLabel` prop from MapViewport interface and all callers
