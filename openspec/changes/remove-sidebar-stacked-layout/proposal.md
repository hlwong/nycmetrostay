## Why

The sidebar consumes ~25% of horizontal screen space to display filter controls and a scoring panel. Sidebar navigation implies "go to a different view" but these are tools that modify the current view — a UX anti-pattern. Users need maximum map real estate and filters that feel like tools, not destinations.

## What Changes

- **Remove** the `SidebarProvider` / `AppSidebar` / `SidebarInset` infrastructure entirely
- **Add** an inline filter bar below the header with: search input, sort dropdown, bedrooms toggle, price range slider — the most-used controls
- **Add** a "More filters" popover button for amenities, transit, and exclusion toggles
- **Add** a separate Scoring popover button (sliders icon) for scoring configuration
- **Keep** the existing stacked layout: map on top (~60%), table below (~35%), resizable
- **Remove** the cache status badge (internal concern, not user-facing)
- **Simplify** `SiteHeader` — remove `SidebarTrigger`, keep title + listing count

## Capabilities

### New Capabilities

- `inline-filter-bar`: Inline filter controls (search, sort, bedrooms, price range) with "More filters" overflow popover
- `scoring-popover`: Scoring configuration accessible via popover button instead of sidebar nav item

### Modified Capabilities

- `sidebar-navigation-structure`: Sidebar removed entirely; filter and scoring controls moved to inline bar + popovers
- `site-header-sidebar-trigger`: `SidebarTrigger` removed from header (no sidebar to toggle)

## Impact

- **Remove**: `AppSidebar` component, `SidebarProvider`, `SidebarInset` wrappers
- **Add**: Inline filter bar component, "More filters" popover, scoring popover button
- **Modify**: `App.tsx` (layout structure), `SiteHeader` (remove trigger), `FilterPopover.tsx` (split into inline + accordion sections), `ScoringConfigPanel.tsx` (redesign to flat layout)
- **Unchanged**: MapViewport, POILegend, data table core, apartment details dialog, add/edit sheet
