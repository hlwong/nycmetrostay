# QA Validation Tasks — Map Pin Safety

Generated from spec: `specs/map-pin-safety/spec.md`  
Scope: Desktop-only Chrome DevTools MCP validation  

---

## Phase 1: Add Apartment Flow (no crash)

### QA-01: Add apartment does not crash the app
**Source:** `map-pin-safety → Scenario: Pin not rendered for apartment with undefined coordinates`  
**MCP Tools:** `navigate_page`, `take_snapshot`, `click`, `fill`, `wait_for`, `list_console_messages`  
**Steps:**
1. Navigate to `http://localhost:5173` (or current dev server URL)
2. Take a snapshot baseline — verify app renders normally with DataTable and MapViewport visible
3. Click the "Add" button in the DataTable CardAction area
4. Verify dialog appears with address input field
5. Fill the Address field with `"999 Test Street"` (or any new address not in current list)
6. Click "Add apartment" submit button
7. Wait for toast notification or DOM update confirming addition
8. Take snapshot — verify app still renders fully (no ErrorBoundary fallback)
9. Check console — `list_console_messages` should show no errors  
**Expected:** App remains functional; new apartment row appears in table; map stays responsive

### QA-02: No pin renders for the newly added apartment
**Source:** `map-pin-safety → Scenario: Pin not rendered for apartment with undefined coordinates`  
**MCP Tools:** `take_snapshot`, `click`, `hover`, `list_network_requests`  
**Steps:**
1. After adding a new apartment (QA-01), take a snapshot of the map area
2. Verify no pin marker appears at any location that would correspond to an unlocated apartment
3. Hover over the existing pins for mock apartments — verify they still render and are interactive
4. Check network requests — verify no geocoding API was called (backend not running in test env)  
**Expected:** Only mock apartments with valid lat/long show pins; new apartment has no pin

### QA-03: Console remains clean after save flow
**Source:** `map-pin-safety → Scenario: Pin renders only for apartments with valid numeric coordinates`  
**MCP Tools:** `list_console_messages`, `take_screenshot`  
**Steps:**
1. After completing QA-01 (add apartment), call `list_console_messages` with `types: ["error"]`
2. Verify zero error messages in the console
3. Take a screenshot of the full page to confirm ErrorBoundary is NOT displayed  
**Expected:** No errors; ErrorBoundary not shown; app renders normally

---

## Phase 2: Table and Compare Functionality (coordinates-agnostic)

### QA-04: New apartment appears in DataTable
**Source:** `map-pin-safety → Scenario: New apartment appears in table after save`  
**MCP Tools:** `take_snapshot`, `click`, `wait_for`  
**Steps:**
1. After adding a new apartment (QA-01), take snapshot of the DataTable area
2. Verify the newly added address appears as a row in the table
3. Click on the new apartment's row — verify it becomes selected (highlighted)  
**Expected:** Row visible with entered address data; click selects the row

### QA-05: Compare checkboxes work for any apartment regardless of coordinates
**Source:** `map-pin-safety → Scenario: Compare checkboxes work for apartments without coordinates`  
**MCP Tools:** `take_snapshot`, `click`, `wait_for`  
**Steps:**
1. Take snapshot of DataTable with compare checkbox column visible
2. Click the checkbox on one existing mock apartment row (has valid coordinates)
3. Click the checkbox on another existing mock apartment row
4. Wait for "X/3 checked" badge to update in the footer area
5. Verify badge shows `2/3 checked`  
**Expected:** Checkboxes toggle correctly; compare count updates

### QA-06: Compare sheet opens and displays selected apartments
**Source:** `map-pin-safety → Scenario: Pin renders only for apartments with valid numeric coordinates` (indirect — verify compare state survives add flow)  
**MCP Tools:** `take_snapshot`, `click`, `wait_for`  
**Steps:**
1. After adding an apartment and selecting 2 rows via checkboxes, click "Compare checked" button in DataTable header
2. Take snapshot of the CompareSheet dialog content
3. Verify both selected apartments display with their address, rent, bedrooms data
4. Close the compare sheet  
**Expected:** Compare sheet opens correctly; apartment data displays properly

---

## Phase 3: Stability Repeated Runs

### QA-07: Repeat add flow ×3 without degradation
**Source:** `map-pin-safety → all scenarios` (stability validation)  
**MCP Tools:** `navigate_page`, `take_snapshot`, `click`, `fill`, `wait_for`, `list_console_messages`, `take_screenshot`  
**Steps:**
1. Reload the page (`navigate_page` with reload=true)
2. Perform add-flow QA-01 three times in sequence (add 3 different addresses each time)
3. After each addition, verify no errors via `list_console_messages`
4. Take screenshot after each addition to confirm consistent UI state  
**Expected:** All three additions succeed; app remains stable; no crashes or console errors
