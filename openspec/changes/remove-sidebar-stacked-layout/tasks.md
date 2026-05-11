## 1. Frontend — Split FilterPopover into inline + advanced sections

- [ ] 1.1 Split `FilterPopover.tsx` into inline controls (search, sort, bedrooms, price range) and advanced accordion (amenities, transit, exclusions) — either as separate components or a mode prop
- [ ] 1.2 Move "Save filter set" button into the advanced accordion section (appears in "More filters" popover)

## 2. Frontend — Create InlineFilterBar component

- [ ] 2.1 Create `frontend-v2/src/components/InlineFilterBar.tsx` rendering the inline controls (search, sort, bedrooms, price range), a "More filters" popover trigger containing the advanced accordion section, and a scoring popover trigger
- [ ] 2.2 Wire "More filters" popover to contain amenity toggles, transit toggles, exclusion toggles, and "Save filter set" button
- [ ] 2.3 Wire scoring popover to contain `ScoringConfigPanel`

## 3. Frontend — Redesign ScoringConfigPanel layout

- [ ] 3.1 Remove card/accordion wrapper from `ScoringConfigPanel` — replace with flat sections separated by `<hr />` dividers (matching `FilterPopover` style)
- [ ] 3.2 Apply consistent typography: `text-muted-foreground text-xs uppercase tracking-wide` for section labels, `font-medium text-xs` for field labels
- [ ] 3.3 Ensure sections expand to fill popover width (no inset/card constraint)
- [ ] 3.4 Ensure config doesn't reload unnecessarily on popover reopen (consider `keepMounted` or verify remount is acceptable)

## 4. Frontend — Simplify SiteHeader

- [ ] 4.1 Remove `SidebarTrigger` and `Separator` from `SiteHeader`
- [ ] 4.2 Keep title ("Apartment search") and listing count subtitle

## 5. Frontend — Restructure App.tsx layout

- [ ] 5.1 Remove `SidebarProvider`, `AppSidebar`, `SidebarInset` imports and usage
- [ ] 5.2 Remove `AppSidebar` prop wiring (search, bedrooms, price, sort, amenities, transit, exclusions — move to InlineFilterBar)
- [ ] 5.3 Render `InlineFilterBar` between `SiteHeader` and the map/table content in both wide and narrow (`isNarrowLayout`) layout paths
- [ ] 5.4 Ensure stacked vertical layout (`orientation="vertical"`) is preserved
- [ ] 5.5 Remove `cacheAvailable` prop and related cache badge references

## 6. Frontend — Cleanup

- [ ] 6.1 Remove `app-sidebar.tsx` file (no longer imported)
- [ ] 6.2 Check for and remove `app-sidebar.test.tsx` if it exists
- [ ] 6.3 Remove unused sidebar-related imports from App.tsx

## 7. Validation

- [ ] 7.1 `tsc --noEmit` — no type errors
- [ ] 7.2 `npx vitest run` — all tests pass
- [ ] 7.3 `biome check` — no lint errors
- [ ] 7.4 `openspec validate --all` — all specs pass
- [ ] 7.5 Manual: Verify filter bar renders below header in both wide and narrow layouts
- [ ] 7.6 Manual: Verify map fills full width (no sidebar), table below
- [ ] 7.7 Manual: Verify "More filters" popover opens/closes with amenities, transit, exclusions, and Save button
- [ ] 7.8 Manual: Verify scoring popover opens/closes with redesigned ScoringConfigPanel (flat layout, no card)
- [ ] 7.9 Manual: Verify all inline filter controls function (search, sort, bedrooms, price range)
