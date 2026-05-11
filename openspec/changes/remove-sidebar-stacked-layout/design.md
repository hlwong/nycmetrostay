## Context

The sidebar currently holds filter controls (search, sort, bedrooms, price, amenities, transit, exclusions) and a scoring config panel in a fixed-width panel. This consumes ~25% of horizontal space. The stacked layout (map on top, table below, `orientation="vertical"`) is already the primary layout. Users want the map to fill full width and filters to be inline controls rather than sidebar navigation items.

## Goals / Non-Goals

**Goals:**

- Remove sidebar infrastructure entirely (`SidebarProvider`, `AppSidebar`, `SidebarInset`)
- Add inline filter bar with search, sort, bedrooms, price range
- Add "More filters" popover for amenities, transit, exclusion toggles
- Add separate scoring popover button
- Map fills full horizontal width, stacked above table
- Simplify `SiteHeader` (remove `SidebarTrigger`)

**Non-Goals:**

- No new filter capabilities — same filter logic, different UI
- No mobile-responsive changes (already handled by `isNarrowLayout`)
- No layout direction change (already stacked)
- No changes to Add/Edit/Compare sheets or details dialog

## Decisions

### 1. Filter bar placement: below header, above map

**Chosen:** Dedicated inline bar between `SiteHeader` and `MapViewport`.

**Rationale:** Filters affect both map and table. Placing them above the map (highest visual priority) makes the filter → result flow obvious. The action bar (Compare, Add, Edit, Columns) stays with the table since those actions operate on table rows.

### 2. Inline vs popover split

**Chosen:** Search, sort, bedrooms, price range inline. Amenities, transit, exclusions in "More filters" popover.

**Rationale:** The first four are used constantly — inline reduces clicks. Amenities/transit/exclusions are used less frequently and are already collapsible sections in the current sidebar — a popover is the natural evolution.

### 3. Scoring as separate button

**Chosen:** Standalone button (sliders icon) in the filter bar, opening `ScoringConfigPanel` in a popover.

**Rationale:** Scoring is a configuration concern, not a filter. A separate button makes this distinction clear. Used rarely (~once per session) — doesn't need inline space.

### 4. Remove cache badge

**Chosen:** Remove entirely.

**Rationale:** Cache status is an implementation detail. Users don't make decisions based on it. If debugging is needed, it can be surfaced in dev tools or a debug panel.

### 5. Keep stacked layout direction

**Chosen:** Unchanged — `orientation="vertical"` with `ResizablePanelGroup`.

**Rationale:** The map (~60%) stacked above table (~35%) is the current layout and works well. No need to change direction.

## Risks / Trade-offs

- **[Risk] Filter bar adds vertical height** → One row of controls (~48px). Acceptable trade-off for removing 15.5rem of horizontal space.
- **[Risk] Amenities/transit less discoverable** → Mitigated by "More filters" button label. Already low-discoverability in collapsible sidebar sections.
- **[Risk] Scoring less prominent** → Acceptable — scoring is set-and-forget. Power users know where to find it.
