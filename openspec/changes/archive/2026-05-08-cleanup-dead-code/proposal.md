## Why

react-doctor scan found 108 dead code issues — 16 unused files, 71 unused export references, and 21 unused type references. All verified safe to remove: no imports anywhere, no barrel index re-exports, no dynamic import references.

## What Changes

- Delete 16 unused files:
  - 5 nav-* demo components (nav-documents, nav-main, nav-secondary, nav-user)
  - 1 legacy data-table (replaced by apartment-data-table)
  - 1 removed layout component (summary-bar)
  - 9 unused shadcn/ui components (alert, animated-circular-progress-bar, avatar, breadcrumb, chart, collapsible, drawer, empty, radio-group, tabs)
- Remove `useTheme` export from theme-provider.tsx (all consumers use next-themes directly)
- Remove `APIError` type from re-exports in types/index.ts (kept internally in api/client.ts)

## Capabilities

### Modified Capabilities

None — dead code removal only, no behavioral changes.

## Impact

- **Frontend files**: 16 delete + 2 edit (theme-provider.tsx, types/index.ts)
- **No API, backend, or database changes**
- **Removes**: ~2,500 lines of dead code
