# QA Validation Tasks — fix-ui-layout-spacing

Generated from specs in `openspec/changes/fix-ui-layout-spacing/specs/`

---

## Phase 1 — SectionCards Removal

### QA-01: SectionCards component is absent from the page
  Source: `specs/section-cards-grid/spec.md` → REMOVED "Metrics display as individual cards"
  Interaction type: visual
  MCP tools: `navigate_page`, `take_snapshot`, `take_screenshot`
  Steps:
    1. Navigate to `http://localhost:5173/`
    2. `take_snapshot` → capture full page tree
    3. Scan snapshot for any element containing "LISTINGS", "MEDIAN RENT", "BEST SCORE", or "SELECTED" as card titles
    4. `take_screenshot` → capture evidence
  Expected: No SectionCards grid of 4 metric cards is present. No "LISTINGS", "MEDIAN RENT", "BEST SCORE", or "SELECTED" card headers exist.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-02: Metric badges render in DataTable toolbar
  Source: `specs/data-table-action-bar/spec.md` → MODIFIED "Workspace metrics render as toolbar badges"
  Interaction type: visual
  MCP tools: `take_snapshot`, `take_screenshot`
  Steps:
    1. `take_snapshot` → capture page tree after DataTable loads
    2. Locate DataTable toolbar area (above the table body)
    3. Verify badges/indicators for listing count, median rent, best score, and selected address are present
    4. `take_screenshot` → capture evidence
  Expected: DataTable toolbar contains badges for listing count, median rent, best score, and selected apartment address.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

---

## Phase 2 — MapViewport Layout

### QA-03: Map panel renders at approximately 60% of container height
  Source: `design.md` D3 (controlled ResizablePanel mode), `specs/interactive-map-view/spec.md` → ADDED "MapViewport SHALL NOT impose a minimum height constraint"
  Interaction type: visual
  MCP tools: `navigate_page`, `evaluate_script`, `take_screenshot`
  Steps:
    1. Navigate to `http://localhost:5173/` (reload to reset panel state)
    2. Wait 1000ms for layout to stabilize
    3. `evaluate_script` → measure the map panel height vs total container height:
       ```js
       () => {
         const panels = document.querySelectorAll('[data-panel-group] > div');
         if (panels.length < 2) return { error: 'panels not found' };
         const mapPanel = panels[0];
         const tablePanel = panels[1];
         const total = mapPanel.parentElement.clientHeight;
         return {
           total,
           mapHeight: mapPanel.clientHeight,
           tableHeight: tablePanel.clientHeight,
           mapPercent: Math.round((mapPanel.clientHeight / total) * 100)
         };
       }
       ```
    4. `take_screenshot` → capture evidence
  Expected: Map panel takes approximately 50-70% of container height (not 75px). Table takes the remainder.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-04: MapViewport has no Card wrapper or title header
  Source: `specs/interactive-map-view/spec.md` → ADDED "MapViewport SHALL render without Card wrapper or decorative header"
  Interaction type: visual
  MCP tools: `take_snapshot`, `take_screenshot`
  Steps:
    1. `take_snapshot` → capture page tree
    2. Search for text "Map viewport" or "Interactive map view" in the snapshot
    3. `take_screenshot` → capture map area
  Expected: No "Map viewport" title or "Interactive map view" subtitle text appears. Map fills its panel without a decorative Card header.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-05: Map score badge and focus label are visible as overlays
  Source: `specs/interactive-map-view/spec.md` → ADDED "Score badge renders as map surface overlay" + "Map focus label overlays the map surface"
  Interaction type: visual
  MCP tools: `take_snapshot`, `take_screenshot`
  Steps:
    1. Select an apartment (click on a table row)
    2. `take_snapshot` → capture page tree
    3. Verify score badge and "Active" / "Filtered view" label are present as map overlays
    4. `take_screenshot` → capture evidence
  Expected: Score badge and focus label ("Active" or "Filtered view") render as overlays on the map surface, not in a Card header.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

---

## Phase 3 — DataTable Flat Structure

### QA-06: DataTable renders without Card wrapper
  Source: `specs/data-table-action-bar/spec.md` → MODIFIED "DataTable SHALL render as a flat structure without Card wrapper"
  Interaction type: visual
  MCP tools: `take_snapshot`, `take_screenshot`, `evaluate_script`
  Steps:
    1. `evaluate_script` → check for Card elements inside DataTable:
       ```js
       () => {
         // Look for shadcn Card pattern: elements with rounded-4xl or card-related classes inside the table area
         const tableArea = document.querySelector('[data-testid]') || document.querySelector('.data-table-area');
         const cards = document.querySelectorAll('.rounded-4xl, [data-slot="card"]');
         return { cardCount: cards.length, inTableArea: Array.from(cards).some(c => c.closest('.flex.h-full.flex-col')) };
       }
       ```
    2. `take_snapshot` → capture page tree around the table
    3. `take_screenshot` → capture evidence
  Expected: DataTable renders as a flat div structure without Card, CardHeader, CardContent, or CardFooter wrappers. No rounded-4xl border-radius on the table container.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-07: Collapsible component is absent from DataTable
  Source: `specs/data-table-action-bar/spec.md` → REMOVED "Action bar adapts when table is collapsed"
  Interaction type: visual
  MCP tools: `take_snapshot`, `evaluate_script`
  Steps:
    1. `take_snapshot` → capture page tree
    2. Search for "Collapse" or "Expand" button text in the snapshot
    3. `evaluate_script` → verify no CollapsibleTrigger elements in DataTable:
       ```js
       () => {
         const triggers = document.querySelectorAll('[data-state="open"], [data-state="closed"]');
         // Check if any are inside the DataTable area (not the sidebar)
         const inTable = Array.from(triggers).some(t => t.closest('.overflow-x-auto'));
         return { collapsibleTriggers: triggers.length, inTable };
       }
       ```
  Expected: No "Collapse" or "Expand" buttons exist in the DataTable. The table is always fully visible.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-08: DataTable toolbar contains all expected actions
  Source: `specs/data-table-action-bar/spec.md` → MODIFIED "Inline toolbar renders with visual hierarchy"
  Interaction type: visual
  MCP tools: `take_snapshot`, `take_screenshot`
  Steps:
    1. `take_snapshot` → capture page tree
    2. Verify toolbar contains: listing count badge, Compare "X/3 compared" badge, column visibility dropdown, Add button, Edit button
    3. Verify Add button has more prominent variant than Edit
    4. `take_screenshot` → capture toolbar area
  Expected: Inline toolbar above the table shows 5+ elements: listing count, compare badge, columns dropdown, Add, Edit. No Collapse button present.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

---

## Phase 4 — Sidebar & Resizable

### QA-09: Sidebar footer fully hidden in collapsed mode
  Source: `specs/sidebar-navigation-structure/spec.md` → MODIFIED "Sidebar SHALL have a footer area for workspace status"
  Interaction type: mouse (hover to expand, leave to collapse)
  MCP tools: `take_snapshot`, `take_screenshot`, `hover`
  Steps:
    1. `take_snapshot` → capture baseline (sidebar expanded)
    2. Verify "Cache-first · Active" text + "Active" Badge are visible in sidebar footer
    3. Collapse sidebar by moving mouse away (or use keyboard shortcut if available)
    4. Wait 300ms for collapse animation
    5. `take_screenshot` → capture collapsed sidebar
    6. `take_snapshot` → verify footer content is hidden
  Expected: When sidebar is collapsed to icon-only mode, the footer status text AND Badge are both hidden. No orphaned pill remains.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-10: Resizable handle still adjusts panel sizes in controlled mode
  Source: `design.md` D3 (controlled ResizablePanel mode with `size` prop)
  Interaction type: drag
  MCP tools: `evaluate_script`, `take_screenshot`
  Steps:
    1. `evaluate_script` → record initial panel heights
    2. `evaluate_script` → simulate resizing the handle:
       ```js
       () => {
         const handle = document.querySelector('[data-panel-group] [role="separator"]');
         if (!handle) return { error: 'no resizable handle found' };
         const rect = handle.getBoundingClientRect();
         const clientY = rect.top + rect.height / 2;
         // Simulate drag down 100px (expand table, shrink map)
         handle.dispatchEvent(new MouseEvent('mousedown', { clientX: rect.left + rect.width/2, clientY, bubbles: true }));
         for (let i = 1; i <= 20; i++) {
           handle.dispatchEvent(new MouseEvent('mousemove', { clientX: rect.left + rect.width/2, clientY: clientY + i * 5, bubbles: true }));
         }
         handle.dispatchEvent(new MouseEvent('mouseup', { clientX: rect.left + rect.width/2, clientY: clientY + 100, bubbles: true }));
         return { success: true };
       }
       ```
    3. Wait 500ms for layout update
    4. `evaluate_script` → record new panel heights and verify change
    5. `take_screenshot` → capture evidence
  Expected: Panels resize proportionally when handle is dragged. No max/min limits prevent full expansion of either panel.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-11: Relaxed resize limits — maxSize removed, minSize=20 preserved
  Source: `design.md` D5 (relax panel resize limits — remove max, keep soft min at 20%)
  Interaction type: drag
  MCP tools: `evaluate_script`, `take_screenshot`
  Steps:
    1. `evaluate_script` → simulate dragging handle to near-top (map at max):
       ```js
       () => {
         const panels = document.querySelectorAll('[data-panel-group] > div');
         if (panels.length < 2) return { error: 'panels not found' };
         const mapPanel = panels[0];
         const container = mapPanel.parentElement;
         const containerHeight = container.clientHeight;
         const handle = container.querySelector('[role="separator"]');
         if (!handle) return { error: 'handle not found' };
         const rect = handle.getBoundingClientRect();
         const targetY = container.getBoundingClientRect().top + containerHeight - 50; // 50px from bottom
         handle.dispatchEvent(new MouseEvent('mousedown', { clientX: rect.left + rect.width/2, clientY: rect.top, bubbles: true }));
         for (let i = 1; i <= 30; i++) {
           handle.dispatchEvent(new MouseEvent('mousemove', { clientX: rect.left + rect.width/2, clientY: rect.top + (targetY - rect.top) * i / 30, bubbles: true }));
         }
         handle.dispatchEvent(new MouseEvent('mouseup', { clientX: rect.left + rect.width/2, clientY: targetY, bubbles: true }));
         return { success: true, mapHeight: panels[0].clientHeight, containerHeight };
       }
       ```
    2. Wait 500ms
    3. `evaluate_script` → verify map panel is near full container height (no 75% max cap)
    4. `take_screenshot` → capture evidence
  Expected: Map panel can be resized to near 100% of container height. No maxSize=75 restriction prevents this. minSize=20 provides a soft floor against accidentally collapsing to 0.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

---

## Summary

**Total QA scenarios: 11**
- Phase 1 (SectionCards): 2 (QA-01, QA-02)
- Phase 2 (MapViewport): 3 (QA-03, QA-04, QA-05)
- Phase 3 (DataTable): 3 (QA-06, QA-07, QA-08)
- Phase 4 (Sidebar & Resizable): 3 (QA-09, QA-10, QA-11)
