# QA Validation Tasks — qa-frontend-surface-coverage

**Change:** `qa-frontend-surface-coverage`
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only (per template)
**Source spec:** `specs/frontend-qa-coverage/spec.md`

---

This change backfills Chrome DevTools MCP interaction validation for frontend surfaces that were completed before the QA template was standardized. QA tasks cover four phases: sidebar filters, workspace interactions, compare sheet, and cross-cutting concerns.

---

## Phase 1 — Sidebar Filter Panel

### QA-F01: Search input filters listings
  Source: spec § "Search input filters listings"
  Interaction type: input
  MCP tools: take_snapshot, fill(uid), wait_for, evaluate_script, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ (or reload if already loaded)
    2. Take baseline snapshot → record datatable listing count (should be 5)
    3. fill(uid, "72") → type "72" into search input
    4. Wait 1000ms (debounce + re-render time)
    5. take_snapshot → verify listing count decreased to show only apartments matching "72" (expected: 1-2)
    6. fill(uid, "") → clear search input
    7. Wait 1000ms
    8. take_snapshot → verify listing count restored to original (5)
    9. take_screenshot → capture filtered + restored states
  Expected: Typing partial address filters listings; clearing restores full list.

### QA-F02: Sort dropdown reorders listings
  Source: spec § "Sort dropdown reorders listings"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. Take baseline snapshot → note first row apartment address and score
    2. click(uid) → open sort dropdown
    3. click(uid) → select "Price: low to high"
    4. Wait 500ms (state update + reorder time)
    5. evaluate_script → verify first row rent is the lowest among visible listings
    6. take_snapshot → verify "Filtered view" label appears on map
    7. click(uid) → open sort dropdown
    8. click(uid) → select "Match score"
    9. Wait 500ms
    10. evaluate_script → verify rows sorted by score descending
    11. take_screenshot → capture reordered state
  Expected: Sort changes reorder datatable rows; map label updates to "Filtered view."

### QA-F03: Bedroom radio group filters by bedroom count
  Source: spec § "Bedroom radio group filters by bedroom count"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. Take baseline snapshot → verify "All" radio is checked (default)
    2. click(uid) → select "Studio" radio
    3. Wait 500ms
    4. evaluate_script → verify all visible listings have beds value "Studio"
    5. take_screenshot → capture filtered state
    6. click(uid) → select "1BR" radio
    7. Wait 500ms
    8. evaluate_script → verify all visible listings have beds value "1 bed"
    9. click(uid) → select "All" radio
    10. Wait 500ms
    11. take_snapshot → verify all 5 listings visible again
  Expected: Radio buttons filter by bedroom count; "All" restores full list.

### QA-F04: Amenities checkboxes filter by amenities
  Source: spec § "Amenities checkboxes filter by amenities"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. Take baseline snapshot → verify "Amenities" section is expanded; all checkboxes unchecked
    2. click(uid) → check "Laundry" checkbox
    3. Wait 500ms
    4. evaluate_script → verify all visible listings include "Laundry" in their amenities
    5. take_screenshot → capture filtered state
    6. click(uid) → also check "Pets" checkbox
    7. Wait 500ms
    8. evaluate_script → verify listings have BOTH "Laundry" AND "Pets"
    9. click(uid) → uncheck "Laundry"
    10. Wait 500ms
    11. evaluate_script → verify listings have "Pets" (not necessarily Laundry)
    12. click(uid) → uncheck "Pets"
    13. Wait 500ms
    14. take_snapshot → verify all 5 listings restored
  Expected: Checkboxes filter by selected amenities (AND logic); unchecking restores.

### QA-F05: Transit and Exclusions buttons expand and collapse
  Source: spec § "Transit and Exclusions buttons expand and collapse"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), take_screenshot
  Steps:
    1. Take baseline snapshot → verify "Transit" button is collapsed (no child content visible)
    2. click(uid) → click "Transit" button
    3. Wait 300ms
    4. take_snapshot → verify Transit section expanded with child content
    5. click(uid) → click "Transit" button again
    6. Wait 300ms
    7. take_snapshot → verify Transit section collapsed
    8. Repeat steps 1-7 for "Exclusions" button
    9. take_screenshot → capture expanded state for both
  Expected: Expandable buttons toggle visibility of child content on click.

---

## Phase 2 — Workspace Interactions

### QA-W01: Add button opens sheet in create mode
  Source: spec § "Add button opens sheet in create mode"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), take_screenshot
  Steps:
    1. Take baseline snapshot → verify no dialog/sheet is open
    2. click(uid) → click "Add" button in datatable header
    3. Wait 500ms (sheet animation time)
    4. take_snapshot → verify AddApartmentSheet opened with:
       - Title: "Add apartment"
       - Badge: "Create"
       - Empty form fields (address, neighborhood, beds, etc.)
       - Primary button: "Add apartment"
    5. click(uid) → click "Cancel" button
    6. Wait 500ms
    7. take_snapshot → verify sheet closed, workspace unchanged
    8. take_screenshot → capture create mode sheet
  Expected: "Add" button opens empty create form; cancel returns to workspace.

### QA-W02: Edit button opens sheet in edit mode with pre-filled values
  Source: spec § "Edit button opens sheet in edit mode with pre-filled values"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. Ensure an apartment is selected (check "SELECTED" label in sidebar)
    2. click(uid) → click "Edit" button in datatable header
    3. Wait 500ms (sheet animation time)
    4. take_snapshot → verify AddApartmentSheet opened with:
       - Title: "Edit apartment"
       - Badge: "Edit"
       - Fields pre-filled with selected apartment data (address, neighborhood, rent, beds, baths, sqft, transit, score, status, note, amenities)
       - Primary button: "Save changes"
    5. evaluate_script → verify address field value matches selected apartment's address
    6. click(uid) → click "Cancel"
    7. Wait 500ms
    8. take_snapshot → verify sheet closed, selection preserved
    9. take_screenshot → capture edit mode sheet with pre-filled values
  Expected: "Edit" button opens edit form with pre-filled data; cancel preserves workspace.

### QA-W03: Create form validates required address field
  Source: spec § "Create form validates required address field"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. click(uid) → click "Add" button to open create sheet
    2. Wait 500ms
    3. take_snapshot → verify form is open with empty address field
    4. click(uid) → click "Add apartment" submit button (address is empty)
    5. Wait 300ms
    6. take_snapshot → verify:
       - Sheet is still open (did not close)
       - Address input shows validation error (aria-invalid or error text)
       - No new apartment was added to listings
    7. take_screenshot → capture validation error state
  Expected: Submitting with empty address shows validation error; form does not submit.

### QA-W04: Edit form saves changes and preserves workspace state
  Source: spec § "Edit form saves changes and preserves workspace state"
  Interaction type: click + input
  MCP tools: take_snapshot, click(uid), fill(uid), evaluate_script, take_screenshot
  Steps:
    1. Select an apartment and click "Edit"
    2. Wait 500ms
    3. fill(uid, "Updated test note") → change the Note field
    4. Wait 300ms
    5. click(uid) → click "Save changes"
    6. Wait 500ms
    7. take_snapshot → verify:
       - Sheet closed
       - Selected apartment note updated to "Updated test note" in listings
       - Compare state unchanged (checkboxes preserved)
    8. Reverse the change: edit again and restore original note value
    9. take_screenshot → capture before/after edit states
  Expected: Save updates apartment without disturbing compare state or selection.

### QA-W05: Cancel button discards changes and closes sheet
  Source: spec § "Cancel button discards changes and closes sheet"
  Interaction type: click + input
  MCP tools: take_snapshot, click(uid), fill(uid), take_screenshot
  Steps:
    1. Select an apartment and click "Edit"
    2. Wait 500ms
    3. fill(uid, "This change should be discarded") → change the Note field
    4. Wait 300ms
    5. click(uid) → click "Cancel" button
    6. Wait 500ms
    7. take_snapshot → verify:
       - Sheet closed
       - Apartment note is unchanged (original value, not "This change should be discarded")
       - Selection and compare state preserved
    8. take_screenshot → capture post-cancel state
  Expected: Cancel discards form changes without modifying apartment data.

### QA-W06: Datatable column headers sort rows on click
  Source: spec § "Datatable column headers sort rows on click"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. Take baseline snapshot → note row order
    2. click(uid) → click "Score" column header
    3. Wait 300ms
    4. evaluate_script → verify rows sorted by score (check first row score ≤ second row score for ascending)
    5. click(uid) → click "Score" column header again
    6. Wait 300ms
    7. evaluate_script → verify rows sorted by score descending
    8. click(uid) → click "Rent" column header
    9. Wait 300ms
    10. evaluate_script → verify rows sorted by rent
    11. take_screenshot → capture sorted state
  Expected: Column headers toggle sort direction; different columns sort independently.

### QA-W07: Datatable pagination navigates between pages
  Source: spec § "Datatable pagination navigates between pages"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. take_snapshot → check if pagination controls exist (only if > page size rows)
    2. If only 5 listings (1 page), skip with note: "Insufficient data for pagination testing — only 5 listings with default page size"
    3. If pagination controls visible:
       a. Note current page indicator
       b. click(uid) → click "Next" button
       c. evaluate_script → verify page changed, different rows visible
       d. click(uid) → click "Previous" button
       e. evaluate_script → verify returned to first page
       f. take_screenshot → capture pagination state
  Expected: Pagination controls navigate between pages if row count exceeds page size.

---

## Phase 3 — Compare Sheet

### QA-C01: Compare sheet renders 2-panel layout for 2 selected apartments
  Source: spec § "Compare sheet renders 2-panel layout for 2 selected apartments"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. Ensure 0 items in compare set (uncheck all table checkboxes)
    2. Check table checkbox for apartment A (e.g., 201 W 72nd St)
    3. Check table checkbox for apartment B (e.g., 118 Wythe Ave)
    4. Wait 300ms → verify "2/3 checked"
    5. click(uid) → click "Compare checked" button
    6. Wait 500ms (dialog animation time)
    7. take_snapshot → verify:
       - CompareSheet dialog opened with "Compare apartments" title
       - 2-column grid layout (lg:grid-cols-2)
       - First panel labeled "Selected", second "Alternative 1"
       - Each panel shows address, neighborhood, transit, score, baths, note, amenities
    8. take_screenshot → capture 2-panel layout
  Expected: Two selected apartments render side-by-side in compare sheet.

### QA-C02: Compare sheet renders 3-panel layout for 3 selected apartments
  Source: spec § "Compare sheet renders 3-panel layout for 3 selected apartments"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. Close any open compare sheet
    2. Check a third table checkbox (e.g., 92 E 7th St)
    3. Wait 300ms → verify "3/3 checked"
    4. click(uid) → click "Compare checked" button
    5. Wait 500ms
    6. take_snapshot → verify:
       - 3-column grid layout (lg:grid-cols-3)
       - Panels labeled "Selected", "Alternative 1", "Alternative 2"
    7. take_screenshot → capture 3-panel layout
  Expected: Three selected apartments render in a 3-column grid.

### QA-C03: Focus button selects apartment and closes compare sheet
  Source: spec § "Focus button selects apartment and closes compare sheet"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), evaluate_script, take_screenshot
  Steps:
    1. Open compare sheet with 2+ apartments (from QA-C01 or QA-C02)
    2. Note the apartment shown in the "Alternative 1" panel
    3. click(uid) → click "Focus this apartment" on the Alternative 1 panel
    4. Wait 500ms
    5. take_snapshot → verify:
       - Compare sheet closed
       - The alternative apartment is now the selected apartment in workspace
       - "SELECTED" label shows that apartment's address
    6. take_screenshot → capture post-focus state
  Expected: Focus button selects the apartment and closes the compare sheet.

### QA-C04: Close button dismisses compare sheet
  Source: spec § "Close button dismisses compare sheet"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), take_screenshot
  Steps:
    1. Open compare sheet with any apartments
    2. click(uid) → click "Close" button
    3. Wait 300ms
    4. take_snapshot → verify compare sheet closed, workspace unchanged
    5. Verify selection and compare checkboxes preserved from before opening
    6. take_screenshot → capture post-close state
  Expected: Close button dismisses compare sheet without side effects.

---

## Phase 4 — Cross-Cutting Concerns

### QA-X01: Dark theme renders correctly
  Source: spec § "Dark theme renders correctly"
  Interaction type: emulation + visual
  MCP tools: emulate(colorScheme='dark'), take_snapshot, take_screenshot, list_console_messages
  Steps:
    1. Take baseline screenshot in light mode
    2. emulate(colorScheme='dark')
    3. Wait 500ms (theme transition time)
    4. take_screenshot → capture dark mode rendering
    5. take_snapshot → verify key elements still visible: sidebar search, map viewport, datatable, floating card
    6. list_console_messages(types=[error]) → verify no theme-related errors
    7. emulate() → clear emulation for subsequent tests
  Expected: Dark mode renders with readable text and no console errors.

### QA-X02: Empty state appears when search yields no results
  Source: spec § "Empty state appears when search yields no results"
  Interaction type: input
  MCP tools: take_snapshot, fill(uid), wait_for, take_screenshot
  Steps:
    1. fill(uid, "zzzzz-non-existent-address") → type nonsense search query
    2. Wait 1000ms (debounce + filter time)
    3. take_snapshot → verify:
       - Datatable shows empty state message (not just 0 rows)
       - Map viewport remains visible (not hidden)
    4. fill(uid, "") → clear search
    5. Wait 1000ms
    6. take_snapshot → verify listings restored
    7. take_screenshot → capture empty state
  Expected: Empty state displays when no apartments match search; map remains visible.

### QA-X03: Toast notifications appear and dismiss for user actions
  Source: spec § "Toast notifications appear and dismiss for user actions"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), wait_for, take_screenshot
  Steps:
    1. Add 3 apartments to compare set to fill it (or use existing filled state)
    2. Select a 4th apartment and click its "+ Compare" button
    3. Wait 500ms (toast animation time)
    4. take_snapshot → verify toast notification appeared with cap message
       (e.g., "Comparison set is full (max 3). Remove an item first.")
    5. Wait 5000ms (toast auto-dismiss time)
    6. take_snapshot → verify toast dismissed
    7. take_screenshot → capture toast notification
  Expected: Toast appears with correct message and auto-dismisses.

### QA-X04: Lighthouse audit passes accessibility and best-practices thresholds
  Source: spec § "Lighthouse audit passes accessibility and best-practices thresholds"
  Interaction type: audit
  MCP tools: lighthouse_audit(mode='snapshot', device='desktop')
  Steps:
    1. Ensure default workspace view is loaded (no dialogs open)
    2. lighthouse_audit(mode='snapshot', device='desktop')
    3. Verify accessibility score ≥ 90
    4. Verify best-practices score ≥ 80
    5. Note SEO score for reference (no threshold)
  Expected: Accessibility ≥ 90; Best Practices ≥ 80.

---

## Verification Gate

### QA-V01: Build verification (TypeScript compilation)
  Source: tasks.md § 6.1
  Interaction type: terminal
  MCP tools: bash
  Steps:
    1. `cd frontend-v2 && npm run build`
    2. Verify zero TypeScript errors
  Expected: Clean build with zero compilation errors.

### QA-V02: OpenSpec validation
  Source: tasks.md § 6.2
  Interaction type: terminal
  MCP tools: bash
  Steps:
    1. `rtk openspec validate --type change qa-frontend-surface-coverage`
    2. Verify all spec requirements pass validation
  Expected: All requirements pass.

---

## Summary

| Phase | Capability | Tasks | Scope |
|-------|-----------|-------|-------|
| 1 | Sidebar Filter Panel | QA-F01..F05 | Search, sort, bedrooms, amenities, expand/collapse |
| 2 | Workspace Interactions | QA-W01..W07 | Create/edit sheet, validation, save/cancel, datatable sort + pagination |
| 3 | Compare Sheet | QA-C01..C04 | 2-panel, 3-panel, focus, close |
| 4 | Cross-Cutting | QA-X01..X04 | Dark theme, empty states, toasts, Lighthouse |
| V | Verification Gate | QA-V01..V02 | Build + OpenSpec validation |

**Total: 22 scenarios across 5 phases**
