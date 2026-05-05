# QA Validation Tasks — wire-map-interactions

**Change:** `wire-map-interactions`  
**Frontend URL:** http://localhost:5173/  
**Viewport:** Desktop only (per template)  
**Source spec:** Parent change specs (`map-viewport-interaction/spec.md`) + wire-map-interactions proposal requirements

---

This change implements missing interaction wiring in the already-rendered map shell. QA tasks focus exclusively on behaviors that are BROKEN before implementation and must PASS after:
1. Pin click handlers (single-click select, double-click view mode)
2. Compare props wired from App.tsx to MapViewport
3. openViewMode handler for double-click → AddApartmentSheet
4. Pin score display fix (each pin shows own score)
5. Label text fix ("Selected focus" → "Active")

---

## Phase 1 — Pin Score Display Fix

### QA-W01: All pins show correct individual scores after fix
  Source: wire-change spec § "Pin score display SHALL show individual scores per pin" + tasks.md Task 4
  Interaction type: visual / evaluation_script
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ (or reload if already loaded)
    2. Wait for map to initialize (~2000ms)
    3. Evaluate script → inspect all PinScoreDial component `value` props via rendered DOM:
       ```javascript
       document.querySelectorAll('[aria-label*="score"], .circular-progress-ring')
         .map(el => el.getAttribute('value'))
       ```
       (fallback: inspect AnimatedCircularProgressBar elements for their value attributes)
    4. Verify at least 5 pins show non-zero scores matching initialApartments data points: 94, 89, 86, 92, 90
    5. take_screenshot → capture all pins with visible score dials showing distinct colors
  Expected: Every pin displays its own correct individual score (not zeros). Score=94 shows greenish hue; Score=86 shows greenish-teal; no pin shows empty/zero gauge.

---

## Phase 2 — Pin Click Handlers

### QA-W02: Single-click on map pin selects apartment without opening drawer
  Source: `tasks.md` Task 1 + spec § "Pin click SHALL select without opening detail immediately"
  Interaction type: click (canvas/SVG synthetic events)
  MCP tools: evaluate_script, take_snapshot, wait_for, take_screenshot
  Steps:
    1. Take baseline snapshot showing current selected apartment
    2. Evaluate script → identify a different pin's MapMarker SVG element and dispatch single-click via synthetic pointer events:
       ```javascript
       const marker = document.querySelector('.leaflet-marker-icon svg'); // or specific pin selector
       if (marker) {
         marker.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 500, clientY: 300 }));
       }
       ```
    3. Wait 500ms (interaction processing time + any animation/debounce)
    4. take_snapshot → verify:
       - Previously unselected apartment is now selected in table row (check for `bg-muted/30` class on matching row)
       - The floating card overlay updated to show the newly selected apartment's address
    5. Verify NO AddApartmentSheet, dialog, or slide-over panel opened
    6. take_screenshot → capture evidence of pin selection + table highlight without drawer opening
  Expected: Pin single-click sets selectedId; corresponding table row highlights; floating card updates to show new selection; no drawer/dialog/slide-over opens.

### QA-W03: Double-click on pin deselects then opens detail slide-over in view mode
  Source: `tasks.md` Task 1 + spec § "Double-click or Enter key SHALL open detail slide-over"
  Interaction type: click (dblClick) / evaluation_script
  MCP tools: evaluate_script, take_snapshot, wait_for, take_screenshot
  Steps:
    1. Select a pin via single-click (QA-W02 method)
    2. Take snapshot to record current selected apartment ID and table highlight state
    3. Evaluate script → dispatch double-click on same pin's MapMarker element:
       ```javascript
       const marker = /* find the currently selected pin's SVG element */;
       if (marker) {
         marker.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 })); // detail=2 signals dblClick
       }
       ```
    4. Wait 800ms (AddApartmentSheet slide-over animation time + state processing)
    5. take_snapshot → verify:
       - selectedId is null or reset (table row no longer highlighted for the double-clicked pin)
       - AddApartmentSheet opened on right side with all fields in read-only mode
       - Rent displayed as formatted currency ($X,XXX via Intl.NumberFormat)
       - "Edit" button visible near address header
    6. take_screenshot → capture detail slide-over in view mode state
  Expected: Double-click deselects the pin AND opens AddApartmentSheet in read-only view mode with Edit button present for inline transition.

### QA-W04: Drag/pan still preserves selection after click handlers wired
  Source: `tasks.md` Task 1 + spec § "Drag and pan SHALL preserve selection state"
  Interaction type: mouse (canvas/SVG synthetic events)
  MCP tools: evaluate_script, take_snapshot, take_screenshot
  Steps:
    1. Select a pin via single-click (QA-W02 method)
    2. Take snapshot to record selected apartment ID and table highlight
    3. Evaluate script → dispatch synthetic drag on map container:
       ```javascript
       const leafletContainer = document.querySelector('.leaflet-container');
       if (leafletContainer) {
         leafletContainer.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: cx, clientY: cy }));
         for (let i = 1; i <= N; i++) {
           leafletContainer.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: cx + i*3, clientY: cy + i*2 }));
         }
         leafletContainer.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: endX, clientY: endY }));
       }
       ```
    4. Wait 500ms (map rendering time after pan)
    5. take_snapshot → verify same apartment remains selected; table row still highlighted
    6. evaluate_script → re-center on same pin and verify it appears as still-selected
  Expected: Drag/pan does not mutate selectedId despite click handlers being active; selection persists through pan.

---

## Phase 3 — Compare Props Wiring

### QA-W05: "+ Compare" button on map card adds apartment to comparison set with toast
  Source: `tasks.md` Task 2 + spec § "Compare affordance SHALL be accessible from map path" → "Add to compare from floating card"
  Interaction type: click / visual
  MCP tools: take_snapshot, click(uid), wait_for, evaluate_script, take_screenshot
  Steps:
    1. Select an apartment pin on the map (ensure not already in compare set)
    2. Take snapshot → identify "+ Compare" button uid on floating card overlay
    3. Click the "+ Compare" button
    4. Wait 500ms (toast + state update time)
    5. take_snapshot → verify:
       - Apartment ID added to compareSelectedIds[] set (check via evaluate_script or DOM inspection of Badge showing "1/3 checked")
       - Button text changed from "+ Compare" to "✓ Compare"
       - Button is now disabled
    6. take_screenshot → capture toast notification and updated button state
    7. Select a second distinct apartment pin and click its "+ Compare" button
    8. Verify Badge shows "2/3 checked" (or equivalent compare count)
    9. Click "+ Compare" on third distinct apartment to reach cap of 3
    10. Try clicking "+ Compare" on fourth apartment — verify toast error confirms cap reached
  Expected: "+ Compare" adds apartment ID to comparison set; Badge updates count; button transitions to "✓ Compare" disabled state at cap; toast notification fires with proper success/error messages.

### QA-W06: Table checkboxes and map compare are in sync
  Source: `tasks.md` Task 2 — end-to-end consistency check
  Interaction type: click / evaluation_script
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. Use "+ Compare" on map card to add apartment A (QA-W05)
    2. Evaluate script → verify apartment A ID exists in compareSelectedIds[] state
    3. Navigate snapshot → find table checkbox for apartment A and verify it is checked
    4. Click the table checkbox for apartment B to add it via table instead of map
    5. Wait 300ms (state sync time)
    6. Evaluate script → verify both IDs are in compareSelectedIds[] regardless of how they were added
    7. Verify "+ Compare" button on apartment A's card still shows "✓ Compare" (disabled, already in set)
  Expected: Comparison state is unified — adding via map or table checkboxes produces identical compareSelectedIds[] state; UI elements reflect consistent data across both surfaces.

---

## Phase 4 — openViewMode Handler

### QA-W07: Double-click opens AddApartmentSheet in view mode with correct apartment data
  Source: `tasks.md` Task 3 + spec § "Double-click opens read-only detail slide-over"
  Interaction type: click / evaluation_script (canvas/SVG synthetic events)
  MCP tools: evaluate_script, take_snapshot, wait_for, take_screenshot
  Steps:
    1. Select an apartment pin via single-click
    2. Evaluate script → dispatch double-click on that pin's MapMarker SVG element (detail=2 click simulation)
    3. Wait 800ms (sheet animation time)
    4. Take snapshot → verify AddApartmentSheet opened with correct data:
       - Address field matches the selected apartment's address exactly
       - Neighborhood, rent (formatted as $X,XXX), beds, baths, sqft all display correctly
       - All amenities listed
       - Fields are read-only text (no editable inputs)
    5. Verify "Edit" button is present and clickable
    6. take_screenshot → capture view mode state with correct data
  Expected: Double-click opens AddApartmentSheet in view mode displaying the exact selected apartment's full data; all fields read-only; rent formatted as currency.

### QA-W08: Inline view-to-edit transition within mounted sheet
  Source: `tasks.md` Task 3 + spec § "Inline view-to-edit transition within mounted sheet"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), wait_for, take_screenshot
  Steps:
    1. Open AddApartmentSheet in view mode via QA-W07 steps (or double-click a pin)
    2. Take snapshot → identify the "Edit" button uid
    3. Click the Edit button
    4. Wait 500ms (transition animation time)
    5. Take snapshot → verify:
       - Same sheet panel remains mounted in DOM (no close/reopen — same container element, no unmount/remount cycle visible)
       - Fields transitioned from read-only text to editable inputs/textareas/selects
       - "Save" and "Cancel" buttons now available (instead of just Edit button)
    6. take_screenshot → capture edit mode state
  Expected: Sheet remains mounted; fields become editable without closing/reopening the sheet panel.

---

## Phase 5 — Label Text Fix

### QA-W09: Map label shows "Active" by default (not "Selected focus")
  Source: wire-change spec § "Map state label SHALL display 'Active' by default" + tasks.md Task 5 → "Map shows only state label badge"
  Interaction type: visual / evaluation_script
  MCP tools: take_snapshot, take_screenshot, evaluate_script
  Steps:
    1. Navigate to http://localhost:5173/ (fresh load)
    2. Take snapshot of map viewport top-left corner area
    3. Evaluate script → verify the badge text element reads "Active" exactly:
       ```javascript
       const badges = document.querySelectorAll('[class*="badge"]');
       Array.from(badges).map(b => b.textContent.trim());
       ```
    4. Verify at least one badge reads "Active" and NO badge reads "Selected focus"
    5. take_screenshot → capture map with correct label text
  Expected: Default state shows "Active" label badge (not "Selected focus").

### QA-W10: Label switches to "Filtered view" when sidebar filter applied
  Source: wire-change spec § "Map state label SHALL display 'Active' by default" (second scenario) + tasks.md Task 5
  Interaction type: click / visual
  MCP tools: take_snapshot, click(uid), wait_for, evaluate_script, take_screenshot
  Steps:
    1. Ensure map label currently shows "Active" (QA-W09)
    2. Take snapshot → identify the sort dropdown Select trigger uid in sidebar
    3. Click the Sort dropdown → select "Price: low to high" or any non-default sort option
    4. Wait 300ms (state update + label refresh time)
    5. Evaluate script → verify badge text changed to "Filtered view":
       ```javascript
       const badges = document.querySelectorAll('[class*="badge"]');
       Array.from(badges).map(b => b.textContent.trim());
       ```
    6. Verify at least one badge reads exactly "Filtered view"
    7. take_screenshot → capture map with "Filtered view" label after sort change
  Expected: Applying any sidebar filter or sort changes the badge from "Active" to "Filtered view".

---

## Phase 6 — Verification Gate

### QA-W11: Build verification (TypeScript compilation)
  Source: `tasks.md` V.1
  Interaction type: build / terminal
  MCP tools: bash (terminal)
  Steps:
    1. cd frontend-v2 && npm run build
    2. Verify zero TypeScript errors after all changes (pin handlers, props wiring, score fix, label text)
    3. Verify no warnings from MapViewport.tsx or App.tsx type mismatches
  Expected: Clean build with zero compilation errors.

### QA-W12: OpenSpec validation for wire-map-interactions
  Source: `tasks.md` V.2 + spec § "Verification Gate"
  Interaction type: spec compliance / terminal
  MCP tools: bash (terminal)
  Steps:
    1. cd frontend-v2 && rtk openspec validate --type change wire-map-interactions
    2. Verify all spec requirements pass validation
  Expected: All scenarios from every requirement pass; no pending violations.

---

## Summary

| Phase | Capability | Tasks | Scope |
|-------|-----------|-------|-------|
| 1 | Pin Score Display Fix | QA-W01 | Each pin shows its own correct score (not zeros) |
| 2 | Pin Click Handlers | QA-W02, QA-W03, QA-W04 | Single-click select, double-click view mode, drag preserve |
| 3 | Compare Props Wiring | QA-W05, QA-W06 | Map "+ Compare" button adds to set with toast; syncs with table checkboxes |
| 4 | openViewMode Handler | QA-W07, QA-W08 | Double-click opens view mode sheet; inline edit transition works |
| 5 | Label Text Fix | QA-W09, QA-W10 | "Active" default + "Filtered view" on sort/filter change |
| 6 | Verification Gate | QA-W11, QA-W12 | Build check + OpenSpec validation |

**Total: 12 scenarios across 6 phases**
