## 1. Remove SectionCards

- [x] 1.1 Delete `frontend-v2/src/components/section-cards.tsx` and its test file `section-cards.test.tsx`
- [x] 1.2 Remove SectionCards import, JSX rendering, and `formatRent` helper from `App.tsx`
- [x] 1.3 Remove LoadingBanner wrapper that only exists to gate SectionCards rendering (map/table have their own loading state)

## 2. Strip Card wrapper from MapViewport

- [x] 2.1 Replace `<Card className="flex h-full flex-col overflow-hidden">` with `<div className="flex h-full flex-col">` in `MapViewport.tsx`
- [x] 2.2 Replace `<CardHeader>` block (title "Map viewport" + subtitle "Interactive map view") with a thin toolbar `<div>` showing only the score badge when an apartment is selected
- [x] 2.3 Replace `<CardContent className="relative min-h-96 flex-1 p-0">` with `<div className="relative flex-1">` — remove `min-h-96` which causes the 75px panel bug
- [x] 2.4 Remove Card, CardContent, CardDescription, CardHeader, CardTitle imports from MapViewport

## 3. Fix ResizablePanel sizing

- [x] 3.1 In `App.tsx`, switch ResizablePanel from uncontrolled (`defaultSize`) to controlled (`size`) mode for both panels
- [x] 3.2 Remove `maxSize={75}` constraint, reduce `minSize` from 30 to 20 for both panels
- [x] 3.3 Ensure `panelSizes` state sums to 100 and updates correctly via `onResize` callbacks. Consider debouncing or using `requestAnimationFrame` to avoid jank from React re-renders on every high-DPI resize event — update state on mouseup or throttle to ~60fps.

## 4. Refactor DataTable — flat structure, no Collapsible

- [x] 4.1 Remove Collapsible wrapper (`Collapsible`, `CollapsibleContent`, `CollapsibleTrigger`) from `ApartmentDataTable` — the component is always visible
- [x] 4.2 Replace Card → CardHeader → CardContent → CardFooter with flat `<div>` structure: container div → toolbar div (border-b) → table wrapper (overflow-auto flex-1) → pagination div (border-t)
- [x] 4.3 Move the action buttons (refresh, column visibility, Add, Edit) into the new inline toolbar alongside the existing listing count badge and Compare badge
- [x] 4.4 Remove `dockOpen`, `onCollapse` props from `ApartmentDataTable` interface — component is always in "docked" mode
- [x] 4.5 Remove Card, CardContent, CardFooter, CardHeader, CardTitle, Collapsible, CollapsibleContent, CollapsibleTrigger imports
- [x] 4.6 Remove `ArrowsInSimpleIcon` and `ArrowsOutSimpleIcon` imports (Collapse/Expand icons no longer needed)

## 5. Add workspace metric badges to DataTable toolbar

- [x] 5.1 Add props to `ApartmentDataTable`: `totalListings`, `medianRent`, `bestScore`, `selectedAddress` (moving these from SectionCards)
- [x] 5.2 Render metric badges in the inline toolbar: listing count (Badge variant="secondary"), median rent (text label), best score (Badge variant="secondary"), selected address (truncated text)
- [x] 5.3 Pass metric values from `App.tsx` to `ApartmentDataTable`

## 6. Clean up App.tsx

- [x] 6.1 Remove `tableDockOpen` state, `onCollapse` handler, and SummaryBar conditional rendering from App.tsx
- [x] 6.2 Remove `SummaryBar` import
- [x] 6.3 Remove all `dockOpen` and `onCollapse` prop passing to ApartmentDataTable (both desktop and narrow layout branches)
- [x] 6.4 Pass new metric props (`totalListings`, `medianRent`, `bestScore`, `selectedAddress`) to ApartmentDataTable

## 7. Fix sidebar orphaned badge

- [x] 7.1 In `app-sidebar.tsx`, add `group-data-[collapsible=icon]:hidden` to the wrapper `<div>` containing the status text and Badge so the entire footer content hides on collapse
- [x] 7.2 Verify Badge is not visible in collapsed sidebar mode

## 8. Format, type-check, and verify

- [x] 8.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 8.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 8.3 Run `npx vitest run` to ensure existing tests pass (update any broken assertions)
- [ ] 8.4 Verify layout on `localhost:5173` — left for visual QA validation: map panel should render at ~60% height, SectionCards space is reclaimed, DataTable is flat, sidebar badge collapses correctly
