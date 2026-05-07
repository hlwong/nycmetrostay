# QA Validation Tasks — redesign-layout-vertical-stack

**Generated:** 2026-05-07  
**Frontend URL:** http://localhost:5173/  
**Scope:** Desktop only, 5 standard viewports (1024×768, 768×1024, 1280×720, 1920×1080, 1400×900)

---

## Phase 1 — Layout: Vertical Split + Icon Sidebar

### QA-01: Vertical split renders MapViewport above DataTable
- **Source:** specs/vertical-split-layout/spec.md → "Main content SHALL use vertical resizable split" → "MapViewport renders above DataTable in vertical stack"
- **Interaction type:** visual
- **MCP tools:** `navigate_page`, `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/` (or reload if already loaded)
  2. Wait for apartments to load
  3. `take_snapshot` → verify MapViewport panel appears above DataTable panel in a11y tree
  4. `take_screenshot` → capture evidence of vertical layout
- **Expected:** MapViewport panel is rendered above the DataTable panel; a horizontal resize handle separates them; both panels visible simultaneously
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-02: Default split ratio is approximately 60/40 map/table
- **Source:** specs/vertical-split-layout/spec.md → "Vertical split SHALL enforce min/max panel size constraints" → "Default split ratio is 60/40 map/table"
- **Interaction type:** visual
- **MCP tools:** `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Wait for apartments to load
  3. `evaluate_script` → read panel heights from DOM (`clientHeight` of map panel vs data table panel)
  4. Verify map panel height ≈ 60% of total, table panel ≈ 40%
  5. `take_screenshot` → capture default split ratio
- **Expected:** MapViewport panel occupies approximately 60% of available vertical space; DataTable panel occupies approximately 40%
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-03: Drag resize handle adjusts panel heights
- **Source:** specs/vertical-split-layout/spec.md → "Main content SHALL use vertical resizable split" → "Drag resize handle adjusts panel heights"
- **Interaction type:** drag
- **MCP tools:** `take_snapshot`, `drag`, `evaluate_script`, `take_screenshot`
- **Steps:**
  1. `take_snapshot` → identify resize handle uid
  2. `drag(from_uid=resizeHandle, to_uid=targetElement)` → drag handle down by ~100px (or use evaluate_script for pixel-precise drag)
  3. Wait 200ms
  4. `evaluate_script` → verify MapViewport panel height increased, DataTable panel height decreased
  5. `take_screenshot` → capture after-drag state
- **Expected:** Panel heights adjust in real-time following the cursor; resize handle remains draggable within min/max bounds
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-04: MapViewport panel enforces min/max size constraints
- **Source:** specs/vertical-split-layout/spec.md → "Vertical split SHALL enforce min/max panel size constraints" → "MapViewport panel cannot collapse below 30%" / "cannot exceed 75%"
- **Interaction type:** drag
- **MCP tools:** `evaluate_script`, `take_screenshot`
- **Steps:**
  1. `evaluate_script` → attempt to set panel size to 10% via direct panel resize (if API available)
  2. Or drag handle to extreme positions
  3. `evaluate_script` → verify min panel height is ≥ 30% of viewport, max ≤ 75%
  4. `take_screenshot` → capture constraint boundary
- **Expected:** MapViewport stops shrinking at 30%; stops expanding at 75%
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-05: DataTable collapse toggles between summary and full table
- **Source:** specs/vertical-split-layout/spec.md → "DataTable collapse behavior SHALL persist in vertical layout" → "Collapse table expands map" / "Expand table restores split view"
- **Interaction type:** click
- **MCP tools:** `take_snapshot`, `click`, `take_screenshot`
- **Steps:**
  1. `take_snapshot` → find "Collapse" button uid in DataTable header
  2. `click(uid)` → collapse
  3. Wait 300ms
  4. `take_snapshot` → verify SummaryBar appears in bottom panel
  5. `take_screenshot` → capture collapsed state
  6. `take_snapshot` → find "Expand table" button uid
  7. `click(uid)` → expand
  8. Wait 300ms
  9. `take_snapshot` → verify full DataTable renders in bottom panel
  10. `take_screenshot` → capture expanded state
- **Expected:** Collapse shows SummaryBar + expands map; Expand restores full DataTable at previous split ratio
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-06: Icon sidebar renders in collapsed mode with two entries
- **Source:** specs/icon-sidebar-navigation/spec.md → "Sidebar SHALL use collapsible icon mode" → "Sidebar collapses to icon-only mode" + "Sidebar SHALL contain exactly two navigation entries"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `take_screenshot`
- **Steps:**
  1. `take_snapshot` → verify sidebar a11y tree shows icon-only entries
  2. Verify exactly two entries present: Filters and Scoring
  3. `take_screenshot` → capture collapsed icon sidebar
- **Expected:** Sidebar is ~48px wide with Filter and SlidersHorizontal icons visible; no text labels; no footer content
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-07: Hovering sidebar expands to show labels
- **Source:** specs/icon-sidebar-navigation/spec.md → "Sidebar SHALL use collapsible icon mode" → "Hovering sidebar expands to show labels"
- **Interaction type:** hover
- **MCP tools:** `take_snapshot`, `hover`, `take_snapshot`, `take_screenshot`
- **Steps:**
  1. `take_snapshot` → baseline collapsed state
  2. `hover(uid)` → hover sidebar region
  3. Wait 200ms (slide animation)
  4. `take_snapshot` → verify "Filters" and "Scoring" text labels visible
  5. `take_screenshot` → capture expanded state
- **Expected:** Sidebar expands to full width; "Filters" and "Scoring" labels visible; collapses back when cursor leaves
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-08: No footer content in sidebar
- **Source:** specs/icon-sidebar-navigation/spec.md → "Sidebar footer content SHALL be removed"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `take_screenshot`
- **Steps:**
  1. `hover` sidebar to expand
  2. `take_snapshot` → verify only Filters and Scoring entries in sidebar nav
  3. Scroll sidebar if needed
  4. Verify no "Powered by", branding, or help text present
  5. `take_screenshot` → capture expanded sidebar
- **Expected:** Only Filters and Scoring entries visible; no footer content
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

---

## Phase 2 — FilterPopover

### QA-09: Clicking Filters sidebar entry opens popover
- **Source:** specs/popover-filter-panel/spec.md → "Filter controls SHALL render inside a Popover" → "Clicking Filters sidebar entry opens popover"
- **Interaction type:** click
- **MCP tools:** `take_snapshot`, `click`, `take_snapshot`, `take_screenshot`
- **Steps:**
  1. `hover` sidebar to expand, or work with collapsed icons
  2. `take_snapshot` → find Filters entry uid
  3. `click(uid)` → click Filters entry
  4. Wait 300ms
  5. `take_snapshot` → verify popover appears in a11y tree
  6. `take_screenshot` → capture popover open state
- **Expected:** Popover opens to right of sidebar; positioned near Filters entry; contains all filter controls
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-10: FilterPopover contains all existing filter controls
- **Source:** specs/popover-filter-panel/spec.md → "Filter controls SHALL render inside a Popover" → "Popover contains all existing filter controls"
- **Interaction type:** visual + click
- **MCP tools:** `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Open FilterPopover (click Filters entry)
  2. `take_snapshot` → verify search input, bedroom toggle group, cost slider, amenity/transit/exclusion accordions all present
  3. `take_screenshot` → capture full popover content
- **Expected:** Search input, bedroom toggle, cost slider, and all three accordions visible and functional
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-11: Filter interactions work inside popover (bedroom toggle)
- **Source:** specs/popover-filter-panel/spec.md → "Filter controls SHALL render inside a Popover" → "Filter interactions work inside popover"
- **Interaction type:** click
- **MCP tools:** `take_snapshot`, `click`, `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Open FilterPopover
  2. `take_snapshot` → find bedroom toggle uid (e.g., "1BR" button)
  3. `click(uid)` → toggle 1BR
  4. Wait 300ms
  5. `evaluate_script` → verify apartment count changed in DataTable
  6. `take_screenshot` → capture filtered state
- **Expected:** Toggling bedroom filter changes apartment list immediately; popover remains open
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-12: Filter interactions work inside popover (cost slider)
- **Source:** specs/popover-filter-panel/spec.md → "Filter controls SHALL render inside a Popover" → "Filter interactions work inside popover"
- **Interaction type:** drag
- **MCP tools:** `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Open FilterPopover
  2. `evaluate_script` → programmatically adjust slider thumb values
  3. Wait 300ms
  4. `evaluate_script` → verify apartment count changed
  5. `take_screenshot` → capture slider-adjusted state
- **Expected:** Cost slider changes filter apartment list immediately; popover remains open
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-13: FilterPopover and ScoringPopover can be open simultaneously
- **Source:** specs/popover-filter-panel/spec.md → "FilterPopover SHALL be independently openable" → "Opening Filters does not close Scoring"
- **Interaction type:** click
- **MCP tools:** `take_snapshot`, `click`, `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Click Filters entry → FilterPopover opens
  2. Click Scoring entry → ScoringPopover opens
  3. `take_snapshot` → verify both popovers present in a11y tree
  4. `take_screenshot` → capture both popovers open
- **Expected:** Both popovers render side by side; interacting with one does not close the other
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-14: FilterPopover content scrolls on short viewport
- **Source:** specs/popover-filter-panel/spec.md → "Popover content SHALL scroll if it exceeds viewport height"
- **Interaction type:** visual
- **MCP tools:** `emulate`, `take_screenshot`
- **Steps:**
  1. Resize browser to 1024×768
  2. Open FilterPopover
  3. `evaluate_script` → verify popover height is capped at 80vh and has `overflow-y: auto`
  4. `take_screenshot` → capture scrollable popover
- **Expected:** Popover height capped at ~614px (80% of 768px); all controls accessible via scroll
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

---

## Phase 3 — ScoringPopover

### QA-15: Clicking Scoring sidebar entry opens popover
- **Source:** specs/popover-scoring-panel/spec.md → "Scoring controls SHALL render inside a Popover" → "Clicking Scoring sidebar entry opens popover"
- **Interaction type:** click
- **MCP tools:** `take_snapshot`, `click`, `take_snapshot`, `take_screenshot`
- **Steps:**
  1. `take_snapshot` → find Scoring entry uid
  2. `click(uid)` → click Scoring entry
  3. Wait 300ms
  4. `take_snapshot` → verify popover appears with scoring controls
  5. `take_screenshot` → capture ScoringPopover open
- **Expected:** Popover opens to right of sidebar with all scoring form controls
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-16: ScoringPopover contains all existing scoring controls
- **Source:** specs/popover-scoring-panel/spec.md → "Scoring controls SHALL render inside a Popover" → "Popover contains all existing scoring controls"
- **Interaction type:** visual + scroll
- **MCP tools:** `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Open ScoringPopover
  2. `take_snapshot` → verify budget, bedrooms, bathrooms, sqft, feature importance dropdowns, POI radius, commute destination, arrive-by controls present
  3. Scroll popover if needed
  4. `take_screenshot` → capture full scoring controls
- **Expected:** All Scoring type fields present as editable controls
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-17: Scoring field change triggers debounced save
- **Source:** specs/popover-scoring-panel/spec.md → "Scoring config SHALL save on change when accessed via popover"
- **Interaction type:** keyboard input + network
- **MCP tools:** `take_snapshot`, `fill`, `list_network_requests`, `take_screenshot`
- **Steps:**
  1. Open ScoringPopover
  2. `take_snapshot` → find budget min input uid
  3. `fill(uid, "3500")` → change budget minimum
  4. Wait 500ms (debounce + network round trip)
  5. `list_network_requests` → verify PUT request to `/api/scoring` was made
  6. `take_screenshot` → capture updated field
- **Expected:** PUT /api/scoring called with updated config; popover remains open
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-18: ScoringPopover and FilterPopover can be open simultaneously
- **Source:** specs/popover-scoring-panel/spec.md → "ScoringPopover SHALL be independently openable" → "Opening Scoring does not close Filters"
- **Interaction type:** click
- **MCP tools:** `take_snapshot`, `click`, `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Click Filters entry → FilterPopover opens
  2. Click Scoring entry → ScoringPopover opens
  3. `take_snapshot` → verify both popovers in a11y tree
  4. `take_screenshot` → capture both popovers open
- **Expected:** Both popovers visible simultaneously
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

---

## Phase 4 — Map Enhancements

### QA-19: MapLayersControl dropdown shows all POI categories
- **Source:** specs/map-layers-toggles/spec.md → "Map SHALL provide a LayersControl dropdown" → "LayersControl dropdown shows all POI categories"
- **Interaction type:** click
- **MCP tools:** `click`, `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Select an apartment to show POIs
  2. Locate Layers control (layers icon, typically top-right corner of map)
  3. `click(uid)` → click the Layers control
  4. `take_snapshot` → verify dropdown with POI categories (Transit, Dining, Shopping, Parks, Healthcare, Pharmacy)
  5. `take_screenshot` → capture dropdown open
- **Expected:** Dropdown menu shows all POI categories with checkboxes; all checked by default
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-20: Toggling POI category hides/shows markers
- **Source:** specs/map-layers-toggles/spec.md → "Map SHALL provide a LayersControl dropdown" → "Toggling a category checkbox shows/hides markers"
- **Interaction type:** click
- **MCP tools:** `click`, `take_screenshot`, `evaluate_script`
- **Steps:**
  1. Open LayersControl dropdown
  2. `take_snapshot` → find "Dining" checkbox uid
  3. `click(uid)` → uncheck Dining
  4. Wait 200ms
  5. `evaluate_script` → verify Dining layer group is hidden (points not rendered)
  6. `take_screenshot` → capture map without dining markers
  7. `click(uid)` → re-check Dining
  8. Wait 200ms
  9. `evaluate_script` → verify Dining markers reappear
  10. `take_screenshot` → capture map with dining markers restored
- **Expected:** Unchecking removes category markers immediately; re-checking restores them immediately
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-21: POI legend renders inside MapControlContainer
- **Source:** specs/map-legend-container/spec.md → "POI legend SHALL render inside MapControlContainer" → "Legend renders inside MapControlContainer at expected position"
- **Interaction type:** visual
- **MCP tools:** `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Select an apartment to show POIs
  2. `evaluate_script` → verify legend container is at `bottom: 0; left: 0` position and wrapped in MapControlContainer
  3. `take_screenshot` → capture legend at bottom-left
- **Expected:** Legend positioned at bottom-left; uses popover styling (bg-popover, border, shadow, padding)
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-22: Legend interactions do not propagate to map
- **Source:** specs/map-legend-container/spec.md → "POI legend SHALL render inside MapControlContainer" → "Legend interactions do not propagate to map"
- **Interaction type:** click
- **MCP tools:** `click`, `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Select an apartment (so a specific apartment is selected)
  2. `take_snapshot` → find legend element uid
  3. `click(uid)` → click on the legend
  4. `evaluate_script` → verify selected apartment ID did not change (no deselection from empty-space click)
  5. `take_screenshot` → capture legend after click (apartment still selected)
- **Expected:** Clicking legend does NOT deselect apartment or close popup; scroll does NOT zoom map
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-23: Legend shows POI category counts
- **Source:** specs/map-legend-container/spec.md → "Legend SHALL display POI category counts with colored indicators"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Select an apartment with POI data
  2. `take_snapshot` → verify legend entries show colored dots + labels + counts
  3. `evaluate_script` → verify count values match actual rendered POI marker counts
  4. `take_screenshot` → capture legend with counts
- **Expected:** Each POI category shown with colored dot, label, and visible POI count
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-24: MapFullscreenControl expands map to fill window
- **Source:** specs/map-fullscreen-control/spec.md → "Map SHALL provide a fullscreen toggle control" → "Activating fullscreen expands map to fill window" / "Deactivating fullscreen restores layout"
- **Interaction type:** click
- **MCP tools:** `click`, `evaluate_script`, `take_screenshot`
- **Steps:**
  1. `take_snapshot` → find fullscreen toggle button uid on map
  2. `click(uid)` → enter fullscreen
  3. Wait 500ms (fullscreen transition)
  4. `evaluate_script` → verify map element occupies full viewport (`document.fullscreenElement !== null`)
  5. `take_screenshot` → capture fullscreen map
  6. Press Escape or click fullscreen button again to exit
  7. Wait 500ms
  8. `evaluate_script` → verify map returned to vertical split panel
  9. `take_screenshot` → capture restored layout
- **Expected:** Fullscreen fills entire window; exiting restores vertical split at previous ratio; map state preserved (selection, zoom, visible layers)
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

---

## Phase 5 — Multi-Viewport Layout Verification

### QA-25: Layout at 1920×1080
- **Source:** specs/vertical-split-layout/spec.md + icon-sidebar-navigation/spec.md — visual integrity
- **Interaction type:** visual
- **MCP tools:** `emulate`, `take_screenshot`
- **Steps:**
  1. Set viewport to 1920×1080
  2. Reload page
  3. `take_screenshot` → capture full layout
- **Expected:** All components visible without overflow/clipping; sidebar icons visible; MapViewport + DataTable at ~60/40 split
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-26: Layout at 1400×900
- **Source:** specs/vertical-split-layout/spec.md + icon-sidebar-navigation/spec.md — visual integrity
- **Interaction type:** visual
- **MCP tools:** `emulate`, `take_screenshot`
- **Steps:**
  1. Set viewport to 1400×900
  2. Reload page
  3. `take_screenshot` → capture full layout
- **Expected:** DataTable has adequate horizontal space (~1400px - 48px sidebar); columns readable
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-27: Layout at 1280×720
- **Source:** specs/vertical-split-layout/spec.md + popover-filter-panel/spec.md — scroll behavior
- **Interaction type:** visual
- **MCP tools:** `emulate`, `take_screenshot`
- **Steps:**
  1. Set viewport to 1280×720
  2. Reload page
  3. Open FilterPopover
  4. `take_screenshot` → verify popover scrolls (80vh = 576px max)
  5. Open ScoringPopover
  6. `take_screenshot` → verify popover scrolls
- **Expected:** Popovers cap at 80vh with overflow-y-auto; MapViewport visible above DataTable
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-28: Layout at 1024×768
- **Source:** specs/vertical-split-layout/spec.md + map-layers-toggles/spec.md — responsive behavior
- **Interaction type:** visual
- **MCP tools:** `emulate`, `take_screenshot`
- **Steps:**
  1. Set viewport to 1024×768
  2. Reload page
  3. `take_screenshot` → capture full layout
- **Expected:** Icon sidebar visible at ~48px; MapViewport and DataTable sharing vertical space; DataTable has horizontal scrollbar
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-29: Layout at 768×1024 (portrait)
- **Source:** specs/vertical-split-layout/spec.md — portrait orientation
- **Interaction type:** visual
- **MCP tools:** `emulate`, `take_screenshot`
- **Steps:**
  1. Set viewport to 768×1024
  2. Reload page
  3. `take_screenshot` → capture full layout
- **Expected:** Vertical split still functional despite narrow width; DataTable horizontal scrollbar visible
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

---

## Phase 6 — Regression Checks

### QA-30: "Compare checked" button in DataTable still works
- **Source:** Regression — existing functionality must survive layout restructure
- **Interaction type:** click
- **MCP tools:** `click`, `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Check two apartment checkboxes in DataTable
  2. Click "Compare checked" button
  3. Wait 500ms
  4. `evaluate_script` → verify compare sheet or compare state updated
  5. `take_screenshot` → capture compare result
- **Expected:** Compare functionality unchanged by layout restructure
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-31: Map popup "Add to compare" button still works
- **Source:** Regression — map-viewport-interaction spec
- **Interaction type:** click
- **MCP tools:** `evaluate_script`, `click`, `take_screenshot`
- **Steps:**
  1. Click an apartment pin to select it and show popup
  2. Click "Add to compare" in the popup
  3. Wait 300ms
  4. `evaluate_script` → verify apartment added to compareSelectedIds
  5. `take_screenshot` → capture compare update
- **Expected:** Add to compare from map popup works identically to before
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

### QA-32: DataTable horizontal scrollbar still works
- **Source:** Regression — commit 4c5b8d19 fix must survive layout restructure
- **Interaction type:** visual + scroll
- **MCP tools:** `evaluate_script`, `take_screenshot`
- **Steps:**
  1. `evaluate_script` → verify DataTable's `scrollWidth` > `clientWidth`
  2. `evaluate_script` → scroll table to rightmost column
  3. `take_screenshot` → capture scrolled state showing Score column
- **Expected:** All columns accessible via horizontal scroll; no bleeding into MapViewport (but MapViewport is above now, so no cross-panel bleed possible)
- **Actual:** _(filled during execution)_
- **Verdict:** PASS / FAIL

---

**Total scenarios:** 32  
**Phases:** 6  
**Viewports tested:** 5
