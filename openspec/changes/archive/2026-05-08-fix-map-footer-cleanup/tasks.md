## 1. Remove map focus label badge from MapViewport

- [x] 1.1 In `MapViewport.tsx`, remove the `mapFocusLabel` prop from the `MapViewportProps` interface
- [x] 1.2 In `MapViewport.tsx`, remove the badge rendering block at top-left overlay
- [x] 1.3 In `App.tsx`, remove `mapFocusLabel` prop from both MapViewport usages
- [x] 1.4 In `App.tsx`, remove dead `mapFocusMode` state + all `setMapFocusMode()` calls

## 2. Add map navigation controls

- [x] 2.1 Add Zoom +/- controls to MapViewport (top-left position)
- [x] 2.2 Add Locate button to MapViewport (bottom-right, re-centers on selected apartment)
- [x] 2.3 Move Recenter button from top-right to bottom-left (was conflicting with fullscreen button)

## 3. Revise sidebar footer

- [x] 3.1 In `app-sidebar.tsx`, change footer text to hardcoded "Local Cache" label
- [x] 3.2 In `app-sidebar.tsx`, change Badge to `variant="default"` with "Enabled" text
- [x] 3.3 In `App.tsx`, remove `workspaceStatus` prop from AppSidebar

## 4. Format, type-check, verify

- [x] 4.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 4.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 4.3 Run `npx vitest run` to ensure existing tests pass (162/162)
- [x] 4.4 Verify on `localhost:5173`: no "Active"/"Filtered view" badge on map, zoom/locate/recenter controls non-overlapping, sidebar shows "Local Cache" + green "Enabled"
