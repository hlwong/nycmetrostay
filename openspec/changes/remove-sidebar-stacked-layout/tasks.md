## 1. Frontend — Create InlineFilterBar component

- [ ] 1.1 Create `frontend-v2/src/components/InlineFilterBar.tsx` with search input, sort dropdown, bedrooms toggle, price range slider, "More filters" popover trigger, and scoring popover trigger
- [ ] 1.2 Wire "More filters" popover to contain amenity toggles, transit toggles, and exclusion toggles (same content as current sidebar FilterPopover)
- [ ] 1.3 Wire scoring popover to contain `ScoringConfigPanel`

## 2. Frontend — Redesign ScoringConfigPanel layout

- [ ] 2.1 Remove card/accordion wrapper from `ScoringConfigPanel` — replace with flat sections separated by `<hr />` dividers (matching `FilterPopover` style)
- [ ] 2.2 Apply consistent typography: `text-muted-foreground text-xs uppercase tracking-wide` for section labels, `font-medium text-xs` for field labels
- [ ] 2.3 Ensure sections expand to fill popover width (no inset/card constraint)

## 3. Frontend — Simplify SiteHeader

- [ ] 3.1 Remove `SidebarTrigger` and `Separator` from `SiteHeader`
- [ ] 3.2 Keep title ("Apartment search") and listing count subtitle

## 4. Frontend — Restructure App.tsx layout

- [ ] 4.1 Remove `SidebarProvider`, `AppSidebar`, `SidebarInset` imports and usage
- [ ] 4.2 Remove `AppSidebar` prop wiring (search, bedrooms, price, sort, amenities, transit, exclusions — move to InlineFilterBar)
- [ ] 4.3 Render `InlineFilterBar` between `SiteHeader` and the map/table content
- [ ] 4.4 Ensure stacked vertical layout (`orientation="vertical"`) is preserved

## 5. Frontend — Cleanup

- [ ] 5.1 Remove `app-sidebar.tsx` file (no longer imported)
- [ ] 5.2 Remove cache status badge references from App.tsx
- [ ] 5.3 Remove unused sidebar-related imports from App.tsx

## 6. Validation

- [ ] 6.1 `tsc --noEmit` — no type errors
- [ ] 6.2 `npx vitest run` — all tests pass
- [ ] 6.3 `biome check` — no lint errors
- [ ] 6.4 `openspec validate --all` — all specs pass
- [ ] 6.5 Manual: Verify filter bar renders below header, map fills full width, table below
- [ ] 6.6 Manual: Verify "More filters" popover opens/closes with correct content
- [ ] 6.7 Manual: Verify scoring popover opens/closes with ScoringConfigPanel
- [ ] 6.8 Manual: Verify scoring panel renders flat (no card wrapper, `<hr />` dividers, fills popover width)
- [ ] 6.9 Manual: Verify all filter controls function (search, sort, bedrooms, price range)
