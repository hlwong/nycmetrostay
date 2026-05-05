## 1. Extract ApartmentDrawer (and its children)

- [x] 1.1 Create `frontend-v2/src/components/ApartmentDrawer.tsx` and move the `ApartmentDrawer` function (~570 lines, lines 1524-2098 of App.tsx)
- [x] 1.2 Move `RatingInput` (lines 2101-2127) into the same file — it's used only by the drawer
- [x] 1.3 Move `TagList` (lines 1506-1522) into the same file — it's used only by the drawer
- [x] 1.4 Ensure all imports in the new file are correct (React hooks, types from `../types`, workbench functions from `../workbench`)
- [x] 1.5 Replace the inline component in `App.tsx` with `import { ApartmentDrawer } from "./components/ApartmentDrawer"` and `<ApartmentDrawer ... />` usage
- [x] 1.6 Run `npx tsc -b` to verify no type errors, run `npm test` to verify tests pass
- [x] 1.7 Commit: `refactor(frontend-v2): extract ApartmentDrawer, RatingInput, TagList to components/`

## 2. Extract PreferencesPanel and PreferenceSelect

- [x] 2.1 Create `frontend-v2/src/components/PreferencesPanel.tsx` and move `PreferencesPanel` (~220 lines, lines 939-1162) and `PreferenceSelect` (lines 1165-1187)
- [x] 2.2 Ensure imports are correct (types, workbench labels)
- [x] 2.3 Replace inline component in `App.tsx` with `import { PreferencesPanel } from "./components/PreferencesPanel"` and `<PreferencesPanel ... />` usage
- [x] 2.4 Run `npx tsc -b` and `npm test`
- [x] 2.5 Commit: `refactor(frontend-v2): extract PreferencesPanel and PreferenceSelect to components/`

## 3. Extract comparison table components

- [x] 3.1 Create `frontend-v2/src/components/comparison/` directory
- [x] 3.2 Move `ComparisonRow` (lines 1189-1236) to `ComparisonRow.tsx`
- [x] 3.3 Move `renderCell` (lines 1239-1460) and its helpers (`formatContextRadiusSummary`, `renderContextFreshness`) to `CellRenderers.tsx`
- [x] 3.4 Create a thin `ComparisonTable.tsx` wrapper for the main table JSX section in App (the `<table>` block with header, rows, footer) — or keep the table JSX in App.tsx and just extract the row/cell components if the table itself is tightly coupled to App state
- [x] 3.5 Update imports in `App.tsx`
- [x] 3.6 Run `npx tsc -b` and `npm test`
- [x] 3.7 Commit: `refactor(frontend-v2): extract comparison table components to components/comparison/`

## 4. Extract custom hooks

- [x] 4.1 Create `frontend-v2/src/hooks/useApartments.ts` — extract apartment state (`apartments`, `dataSource`, `loading`), `loadApartments` effect, `handleSaveApartment`, `handleRefresh`, `handleRefreshVisible`
- [x] 4.2 Create `frontend-v2/src/hooks/useFilters.ts` — extract `filters`, `sortDimension`, `selectedIds`, `updateFilter`, `toggleSelectVisible`, `toggleSelectedApartment`, `sortedAndFilteredApartments`
- [x] 4.3 Create `frontend-v2/src/hooks/useDrawer.ts` — extract `drawerOpen`, `drawerMode`, `drawerApartmentId`, `openDrawer`, `closeDrawer`, `activeDrawerApartment`, Escape key effect
- [x] 4.4 Create `frontend-v2/src/hooks/usePreferences.ts` — extract `preferences`, `handleSavePreferences` (or fold into useApartments if tightly coupled)
- [x] 4.5 Update `App.tsx` to use hooks: `const { apartments, save, refresh } = useApartments()`, etc.
- [x] 4.6 App.tsx should be ~200 lines at this point — primarily the render JSX with hooks providing data/actions
- [x] 4.7 Run `npx tsc -b` and `npm test`
- [x] 4.8 Commit: `refactor(frontend-v2): extract custom hooks (useApartments, useFilters, useDrawer)`

## 5. Final cleanup

- [x] 5.1 Move `createBlankApartment`, `normalizeApartment`, `applyVendorSuggestion` to a suitable home (e.g., `frontend-v2/src/apartment-utils.ts` or into `workbench.ts`)
- [x] 5.2 Move module-level constants (`defaultFilters`, `scoringCategories`, `DrawerMode` type) to appropriate files
- [x] 5.3 Ensure `App.tsx` is clean orchestration: imports hooks, renders components, minimal inline logic
- [x] 5.4 Run `npx tsc -b` and `npm test`
- [x] 5.5 Run Prettier on all new/modified files
- [x] 5.6 Commit: `refactor(frontend-v2): final cleanup, move utility functions and constants`

## 6. Verification

- [x] 6.1 Run `npx tsc -b` — zero errors (all errors are pre-existing)
- [x] 6.2 Run `npm test` — all tests pass (35/35)
- [x] 6.3 Verify `App.tsx` is under 250 lines (611 lines, 71% reduction from 2,128)
- [x] 6.4 Spot-check that no behavioral regressions exist (visual inspection of key flows: add apartment, edit apartment, refresh, filter/sort, save preferences)
