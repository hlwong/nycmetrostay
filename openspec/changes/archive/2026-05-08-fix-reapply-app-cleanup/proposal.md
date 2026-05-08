## Why

`App.tsx` changes from `fix-ui-layout-spacing` were lost — SectionCards, SummaryBar, `tableDockOpen` state, `dockOpen`/`onCollapse`/`mapFocusLabel`/`workspaceStatus` props all reverted to pre-fix state. The DataTable and MapViewport component changes survived, so App.tsx is passing props that no longer exist on those components (silently ignored by React). This causes TypeScript-compatible but logically dead code and wasted vertical space.

## What Changes

- Remove `SectionCards` import, component usage, and loading banner wrapper
- Remove `SummaryBar` import and conditional rendering (`tableDockOpen ? DataTable : SummaryBar`)
- Remove `tableDockOpen` state and all `setTableDockOpen` calls
- Remove `dockOpen` and `onCollapse` props from ApartmentDataTable (both desktop + narrow branches)
- Remove `mapFocusLabel` prop from MapViewport calls
- Remove `workspaceStatus="Cache-first · Active"` prop from AppSidebar

## Capabilities

### Modified Capabilities

None — this is re-application of previously specced changes from `fix-ui-layout-spacing`, `fix-map-footer-cleanup`, and `fix-cache-status-badge`.

## Impact

- **Frontend file**: `App.tsx` only
- **Removes**: SectionCards, SummaryBar, tableDockOpen state, dead props, loading banner
