## 1. Remove SectionCards from App.tsx

- [x] 1.1 Remove `import { SectionCards } from "@/components/section-cards"`
- [x] 1.2 Remove the SectionCards JSX block and its loading banner wrapper (~lines 431-458)
- [x] 1.3 Remove the loading wrapper `{isLoading ? <LoadingBanner /> : (...SectionCards...)}` — map/table have their own loading states

## 2. Remove SummaryBar and tableDockOpen

- [x] 2.1 Remove `import { SummaryBar } from "@/components/summary-bar"`
- [x] 2.2 Remove `const [tableDockOpen, setTableDockOpen] = useState(true)`
- [x] 2.3 Replace `{tableDockOpen ? <ApartmentDataTable ... /> : <SummaryBar ... />}` with just `<ApartmentDataTable ... />` in both desktop and narrow layout branches
- [x] 2.4 Remove `dockOpen={tableDockOpen}` and `onCollapse={() => setTableDockOpen(false)}` props from ApartmentDataTable
- [x] 2.5 Remove `SummaryBar` conditional rendering from narrow layout branch

## 3. Remove dead props

- [x] 3.1 Remove `mapFocusLabel={mapFocusMode === "selected" ? "Active" : "Filtered view"}` from both MapViewport usages in App.tsx
- [x] 3.2 Remove `workspaceStatus="Cache-first · Active"` prop from AppSidebar in App.tsx
- [x] 3.3 In `MapViewport.tsx`, remove `mapFocusLabel: string` from the props interface
- [x] 3.4 In `MapViewport.tsx`, remove `mapFocusLabel` from destructuring
- [x] 3.5 In `MapViewport.tsx`, remove the Badge rendering block at lines ~779-782 (`<div className="absolute top-3 left-3 z-20"><Badge>{mapFocusLabel}</Badge></div>`)

## 4. Clean up unused state

- [x] 4.1 Remove `mapFocusMode` state and all `setMapFocusMode()` calls if they exist (already removed in some versions)

## 5. Format, type-check, verify

- [x] 5.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 5.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 5.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 5.4 Verify on `localhost:5173`: no SectionCards, no SummaryBar, no "Active" badge on map, sidebar shows "Local Cache" + "Enabled"
