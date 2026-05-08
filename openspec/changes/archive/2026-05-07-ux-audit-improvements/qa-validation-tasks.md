# QA Validation Tasks — ux-audit-improvements

**Generated:** 2026-05-07  
**Change:** ux-audit-improvements  
**Frontend URL:** http://localhost:5173/  
**Scope:** Desktop-only testing  

---

## Phase 1 — SiteHeader SidebarTrigger

### QA-01: SidebarTrigger renders in SiteHeader
  Source: specs/site-header-sidebar-trigger/spec.md → "SiteHeader SHALL include a SidebarTrigger button" → "SidebarTrigger renders in SiteHeader"
  Interaction type: visual
  MCP tools: navigate_page, take_snapshot, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ (or reload if loaded)
    2. take_snapshot → locate SidebarTrigger button uid in the header area
    3. Verify the button is present in the a11y tree with an accessible name
    4. take_screenshot → capture header with SidebarTrigger visible
  Expected: SidebarTrigger button visible in SiteHeader, positioned left of the title
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-02: SidebarTrigger toggles sidebar between icon and expanded modes
  Source: specs/site-header-sidebar-trigger/spec.md → "SiteHeader SHALL include a SidebarTrigger button" → "SidebarTrigger toggles sidebar"
  Interaction type: click
  MCP tools: take_snapshot, click, wait_for, evaluate_script, take_screenshot
  Steps:
    1. take_snapshot → confirm sidebar is in icon-collapsed mode (verify sidebar width/state)
    2. Identify SidebarTrigger uid and click(uid)
    3. wait_for sidebar expansion → sidebar text labels should become visible
    4. evaluate_script → verify sidebar data-state attribute reflects expanded
    5. take_screenshot → capture expanded sidebar state
    6. click SidebarTrigger again → verify sidebar returns to icon-collapsed mode
    7. take_screenshot → capture collapsed sidebar state
  Expected: Each click toggles sidebar between icon-collapsed and expanded; text labels visible only when expanded
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-03: Separator renders between SidebarTrigger and title
  Source: specs/site-header-sidebar-trigger/spec.md → "SidebarTrigger SHALL be visually separated from the title" → "Separator renders between trigger and title"
  Interaction type: visual
  MCP tools: take_snapshot, take_screenshot
  Steps:
    1. take_snapshot → locate header area
    2. Verify a separator element exists between SidebarTrigger and the title text
    3. take_screenshot → capture header showing trigger → separator → title layout
  Expected: Vertical separator visible between SidebarTrigger and "Apartment search" title
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

---

## Phase 2 — SectionCards Responsive Metric Grid

### QA-04: SectionCards renders as a grid of individual cards at desktop width
  Source: specs/section-cards-grid/spec.md → "Metrics display as individual cards in a responsive grid" → "Desktop viewport shows 4 cards per row"
  Interaction type: visual
  MCP tools: navigate_page, evaluate_script, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/
    2. evaluate_script → verify at least 4 metric Card elements exist, each with a different metric label
    3. evaluate_script → check grid layout has 4 columns at lg breakpoint via computed styles
    4. take_screenshot → capture full SectionCards area showing 4 individual metric cards
  Expected: 4 individual metric cards in a row: Listings, Median Rent, Best Score, Selected
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-04b: Each SectionCard has gradient background styling
  Source: specs/section-cards-grid/spec.md → "Each metric card SHALL have a subtle gradient background" → "Cards render with gradient backgrounds"
  Interaction type: visual
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. evaluate_script → inspect the CSS classList of each metric Card element
    2. Verify each card contains the class `bg-gradient-to-t` and `from-primary/5` and `to-card`
    3. evaluate_script → verify the computed background-image is a gradient (not none)
    4. take_screenshot → capture the SectionCards area showing gradient backgrounds on all cards
  Expected: All 4 metric cards have `bg-gradient-to-t from-primary/5 to-card` class and render with a visible gradient background
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-05: Each metric card displays label, value, and footer description
  Source: specs/section-cards-grid/spec.md → "Each metric card SHALL display label, value, and description" → "Total listings card renders"
  Interaction type: visual
  MCP tools: take_snapshot, take_screenshot
  Steps:
    1. take_snapshot → locate the "Listings" card in the SectionCards grid
    2. Verify card header contains label "Listings" and a numeric value
    3. Verify card footer contains a description text
    4. Repeat for Median Rent, Best Score, and Selected cards
    5. take_screenshot → capture cards with headers and footers visible
  Expected: Each card has a header (label+value) and footer (contextual description text)
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-06: Selected card shows empty state when no apartment selected
  Source: specs/section-cards-grid/spec.md → "Selected apartment card SHALL handle empty state" → "Selected card without apartment"
  Interaction type: visual
  MCP tools: take_snapshot, evaluate_script, take_screenshot
  Steps:
    1. Ensure no apartment is selected (deselect if any active)
    2. take_snapshot → locate the "Selected" card
    3. Verify the card value text reads "No apartment selected" (or equivalent empty-state text)
    4. evaluate_script → verify the empty-state text uses muted styling
    5. take_screenshot → capture the Selected card showing empty state
  Expected: "Selected" card displays "No apartment selected" in muted text when no apartment is selected
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-07: Selected card shows apartment address when apartment is selected
  Source: specs/section-cards-grid/spec.md → "Selected apartment card SHALL handle empty state" → "Selected card with apartment"
  Interaction type: click, visual
  MCP tools: take_snapshot, click, wait_for, take_screenshot
  Steps:
    1. take_snapshot → locate a table row or map pin for an apartment
    2. click the apartment row/pin to select it
    3. wait_for address text to appear in the "Selected" card
    4. take_snapshot → verify the Selected card value is the apartment address
    5. take_screenshot → capture Selected card showing address
  Expected: "Selected" card displays the selected apartment's address as its value
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-08: Workspace Status NOT present in SectionCards
  Source: specs/section-cards-grid/spec.md → "Workspace status SHALL NOT appear in SectionCards" → "SectionCards does not render workspace status"
  Interaction type: visual
  MCP tools: take_snapshot, evaluate_script
  Steps:
    1. take_snapshot → scan all card elements in SectionCards
    2. evaluate_script → search for text containing "Workspace" or "Cache-first" in SectionCards DOM
    3. Verify no "Workspace Status" element exists in the SectionCards area
  Expected: No "Workspace Status" text or badge visible anywhere in the SectionCards grid
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

---

## Phase 3 — Sidebar Navigation Structure

### QA-09: Sidebar header shows app branding when expanded
  Source: specs/sidebar-navigation-structure/spec.md → "Sidebar SHALL have a header area with app branding" → "Sidebar header renders app name when expanded"
  Interaction type: click, visual
  MCP tools: click (SidebarTrigger or hover sidebar), take_snapshot, take_screenshot
  Steps:
    1. Expand the sidebar (click SidebarTrigger or hover sidebar icon area)
    2. wait_for sidebar expansion
    3. take_snapshot → locate SidebarHeader area
    4. Verify icon and "NYCMetroStay" text are present in the header
    5. take_screenshot → capture expanded sidebar with branding visible
  Expected: SidebarHeader displays app icon + "NYCMetroStay" text when sidebar is expanded
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-10: Sidebar header shows only icon when collapsed
  Source: specs/sidebar-navigation-structure/spec.md → "Sidebar SHALL have a header area with app branding" → "Sidebar header shows only icon when collapsed"
  Interaction type: click, visual
  MCP tools: click (SidebarTrigger), wait_for, take_snapshot, take_screenshot
  Steps:
    1. Collapse the sidebar to icon mode (click SidebarTrigger if expanded)
    2. wait_for sidebar collapse animation
    3. take_snapshot → locate SidebarHeader area
    4. Verify only the app icon is visible, app name text is hidden
    5. take_screenshot → capture collapsed sidebar with icon-only header
  Expected: SidebarHeader displays only the app icon when sidebar is in collapsed icon mode
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-11: Sidebar group label "Navigation" appears above menu items when expanded
  Source: specs/sidebar-navigation-structure/spec.md → "Sidebar menu items SHALL be grouped with a label" → "Sidebar group label visible when expanded"
  Interaction type: click, visual
  MCP tools: click (SidebarTrigger), wait_for, take_snapshot, take_screenshot
  Steps:
    1. Expand the sidebar to full mode
    2. wait_for expansion
    3. take_snapshot → locate SidebarGroupLabel element
    4. Verify the label reads "Navigation" (or equivalent) and appears above Filter/Scoring menu items
    5. Verify label uses muted typography styling
    6. take_screenshot → capture sidebar with group label visible
  Expected: "Navigation" group label visible above Filter and Scoring items when sidebar is expanded
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-12: Sidebar footer displays workspace status when expanded
  Source: specs/sidebar-navigation-structure/spec.md → "Sidebar SHALL have a footer area for workspace status" → "Sidebar footer displays workspace status when expanded"
  Interaction type: click, visual
  MCP tools: click (SidebarTrigger), wait_for, take_snapshot, take_screenshot
  Steps:
    1. Expand the sidebar to full mode
    2. wait_for expansion
    3. take_snapshot → locate SidebarFooter area
    4. Verify workspace status text (e.g., "Cache-first") and status badge (e.g., "Active") are present
    5. take_screenshot → capture sidebar footer with status visible
  Expected: SidebarFooter shows workspace status text and badge when sidebar is expanded
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-13: Filters popover opens on click and contains full FilterPopover
  Source: specs/sidebar-navigation-structure/spec.md → "Existing popover behavior SHALL remain unchanged" → "Filters popover opens and closes as before"
  Interaction type: click
  MCP tools: click, wait_for, take_snapshot, take_screenshot
  Steps:
    1. Expand sidebar to see text labels
    2. take_snapshot → locate "Filters" menu button uid
    3. click the Filters button
    4. wait_for popover content (search for filter input text)
    5. take_snapshot → verify popover contains search input, bedrooms toggle, price range slider
    6. take_screenshot → capture Filters popover open
    7. Press Escape or click outside → verify popover closes
  Expected: Filters popover opens on click with full filter controls; closes on Escape
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-14: Scoring popover opens on click and contains ScoringConfigPanel
  Source: specs/sidebar-navigation-structure/spec.md → "Existing popover behavior SHALL remain unchanged" → "Scoring popover opens and closes as before"
  Interaction type: click
  MCP tools: click, wait_for, take_snapshot, take_screenshot
  Steps:
    1. take_snapshot → locate "Scoring" menu button uid
    2. click the Scoring button
    3. wait_for scoring config content (search for budget or bedrooms text)
    4. take_snapshot → verify popover contains scoring configuration controls
    5. take_screenshot → capture Scoring popover open
    6. Press Escape → verify popover closes
  Expected: Scoring popover opens on click with full ScoringConfigPanel; closes on Escape
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

---

## Phase 4 — DataTable Action Bar

### QA-15: Action bar renders between CardHeader and table content
  Source: specs/data-table-action-bar/spec.md → "DataTable SHALL have a dedicated action bar separate from the card header" → "Action bar renders with visual hierarchy"
  Interaction type: visual
  MCP tools: take_snapshot, take_screenshot
  Steps:
    1. take_snapshot → locate DataTable card in the bottom panel
    2. Verify action bar exists between CardHeader and the table body
    3. Verify action bar contains compare badge (left) and action buttons (right)
    4. Verify Add button has more prominent styling than other action buttons
    5. take_screenshot → capture DataTable with action bar visible
  Expected: Action bar renders with compare badge on left, Columns/Add/Edit/Collapse on right; Add is more prominent
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-16: CardHeader contains only title and listing count badge
  Source: specs/data-table-action-bar/spec.md → "DataTable CardHeader SHALL contain only title and listing count badge" → "DataTable header is clean"
  Interaction type: visual
  MCP tools: take_snapshot, evaluate_script, take_screenshot
  Steps:
    1. take_snapshot → locate DataTable CardHeader
    2. Verify CardHeader contains "Datatable" title and a listing count badge
    3. evaluate_script → verify no action buttons (Add, Edit, Collapse) are children of CardHeader's action slot
    4. take_screenshot → capture clean DataTable header
  Expected: CardHeader shows only "Datatable" title + badge; no action buttons in header
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-17: Compare indicator renders as a state badge, not a button
  Source: specs/data-table-action-bar/spec.md → "Compare indicator SHALL render as a state badge, not an action button" → "Compare badge shows current selection count"
  Interaction type: visual
  MCP tools: take_snapshot, evaluate_script, take_screenshot
  Steps:
    1. take_snapshot → locate the compare indicator in the action bar
    2. Verify it is a Badge element (not a Button) with variant="outline" styling
    3. Verify the badge text format is "X/3 compared"
    4. evaluate_script → confirm the element tag is a badge/span, not a button
    5. take_screenshot → capture compare badge in action bar
  Expected: Compare indicator is a badge (not a button) showing "X/3 compared"
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-17b: Action bar buttons have correct visual hierarchy
  Source: specs/data-table-action-bar/spec.md → "Add button SHALL use a more prominent variant than other action buttons" and tasks 5.4
  Interaction type: visual
  MCP tools: take_snapshot, evaluate_script, take_screenshot
  Steps:
    1. take_snapshot → locate all action buttons in the DataTable action bar
    2. evaluate_script → inspect the variant classes on the Add button (should be `variant="default"` or equivalent primary styling)
    3. evaluate_script → inspect the variant classes on Edit, Collapse, and Columns buttons (should be `variant="outline"` or `variant="ghost"`)
    4. Verify the Add button is visually more prominent than secondary action buttons
    5. take_screenshot → capture action bar showing visual hierarchy between Add and other buttons
  Expected: Add button uses a primary/prominent variant; Edit/Collapse/Columns use outline or ghost variants
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-18: Column visibility dropdown opens and lists columns
  Source: specs/data-table-action-bar/spec.md → "DataTable SHALL support column visibility toggling" → "Column visibility dropdown opens"
  Interaction type: click
  MCP tools: take_snapshot, click, wait_for, take_screenshot
  Steps:
    1. take_snapshot → locate "Columns" dropdown trigger button uid in action bar
    2. click the Columns button
    3. wait_for dropdown menu to appear
    4. take_snapshot → verify dropdown contains checkbox items for table columns (Address, Status, Rent, Beds, etc.)
    5. Verify at least some columns have checked checkboxes (visible by default)
    6. take_screenshot → capture column visibility dropdown open
  Expected: Dropdown menu opens listing all table columns with checked/unchecked states
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-19: Toggling column visibility hides/shows column
  Source: specs/data-table-action-bar/spec.md → "DataTable SHALL support column visibility toggling" → "Toggling a column off hides it"
  Interaction type: click
  MCP tools: take_snapshot, click, wait_for, evaluate_script, take_screenshot
  Steps:
    1. Open column visibility dropdown
    2. take_snapshot → note which columns are listed and their current checked state
    3. click one checked column checkbox to uncheck it (e.g., "Baths")
    4. wait_for table re-render
    5. evaluate_script → verify the "Baths" column header is no longer in the table header row
    6. take_screenshot → capture table without the hidden column
    7. Re-open dropdown, re-check the column → verify it reappears
  Expected: Unchecking a column checkbox hides it from the table; re-checking shows it again
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-20: Action bar is hidden when table is collapsed
  Source: specs/data-table-action-bar/spec.md → "DataTable SHALL have a dedicated action bar separate from the card header" → "Action bar adapts when table is collapsed"
  Interaction type: click
  MCP tools: take_snapshot, click, wait_for, take_screenshot
  Steps:
    1. take_snapshot → verify DataTable is in docked (expanded) mode with action bar visible
    2. Locate "Collapse" button uid and click it
    3. wait_for table collapse animation
    4. take_snapshot → verify the action bar is no longer visible
    5. Verify SummaryBar is shown instead
    6. take_screenshot → capture collapsed state
  Expected: Action bar hidden when table is collapsed; SummaryBar shows instead
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

---

## Phase 5 — ResizablePanel Responsive Adaptation

### QA-21: Desktop width uses ResizablePanelGroup with vertical handles
  Source: specs/resizable-panel-responsive/spec.md → "ResizablePanelGroup SHALL stack vertically without handles below md container width" → "Desktop container uses resizable panels"
  Interaction type: visual
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Ensure viewport is at desktop width (1440×900 or similar)
    2. evaluate_script → verify ResizablePanelGroup is present in the layout with vertical orientation
    3. evaluate_script → verify a ResizableHandle element exists between map and table panels
    4. take_screenshot → capture full layout with resize handle visible
  Expected: ResizablePanelGroup with vertical orientation; ResizableHandle visible between map and table
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-22: Narrow container stacks panels without handles
  Source: specs/resizable-panel-responsive/spec.md → "ResizablePanelGroup SHALL stack vertically without handles below md container width" → "Narrow container stacks without handles"
  Interaction type: visual/emulation
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Use evaluate_script to add a narrow container class or resize the browser window to below 768px content width
    2. evaluate_script → verify panels are stacked in a flex column without ResizablePanelGroup wrapper
    3. Verify no ResizableHandle element exists between map and table
    4. take_screenshot → capture stacked layout at narrow width
  Expected: Panels stacked vertically with no resizable handles when container is below 768px
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-23: Map toggle button shows/hides map on narrow layouts
  Source: specs/resizable-panel-responsive/spec.md → "Map SHALL be collapsible on narrow layouts" → "Map toggles open on narrow screens"
  Interaction type: click
  MCP tools: evaluate_script, click, wait_for, take_screenshot
  Steps:
    1. Narrow the container width below 768px
    2. take_snapshot → verify map starts collapsed (if spec says default collapsed) and a toggle button exists
    3. Verify toggle button reads "Show Map" (or equivalent)
    4. click the toggle button
    5. wait_for map to expand into view
    6. take_snapshot → verify map is now visible and DataTable is below it
    7. Verify toggle button text changes to "Hide Map"
    8. take_screenshot → capture map expanded with DataTable below
    9. click toggle again → verify map collapses and button reverts to "Show Map"
  Expected: Toggle button expands/collapses map; button text changes between "Show Map" and "Hide Map"
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

---

**Total QA scenarios:** 25  
**Phases:** 5  
**Capabilities covered:** site-header-sidebar-trigger, section-cards-grid, sidebar-navigation-structure, data-table-action-bar, resizable-panel-responsive
