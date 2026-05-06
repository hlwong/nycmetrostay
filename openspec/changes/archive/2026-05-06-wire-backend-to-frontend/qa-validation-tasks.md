# QA Validation Tasks — wire-backend-to-frontend

Generated from spec interaction keywords. Desktop-only testing at `http://localhost:5173/`.

---

## Phase 1 — Data Table (sort + columns)

### QA-01: Sort columns by clicking headers
**Source:** `specs/apartment-data-table/spec.md` → "Column headers SHALL sort rows on click" → "Column header toggles sort direction"
**Interaction type:** click
**MCP tools:** take_snapshot, click(uid), evaluate_script, take_screenshot
**Steps:**
1. Navigate to `http://localhost:5173/` (reload if already loaded)
2. take_snapshot → find "Rent" column header uid
3. click(uid) on "Rent" header
4. Wait 300ms
5. evaluate_script → check first row's rent value is the lowest in visible rows
6. click(uid) on "Rent" header again
7. Wait 300ms
8. evaluate_script → check first row's rent value is the highest
9. take_screenshot → capture sorted table with sort indicator
**Expected:** Clicking Rent header sorts ascending then descending; sort arrow indicator visible on active column
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-02: Active sort column shows arrow indicator
**Source:** `specs/apartment-data-table/spec.md` → "Column headers SHALL sort rows on click" → "Active sort column shows visual indicator"
**Interaction type:** visual (verify via snapshot)
**MCP tools:** take_snapshot, click(uid), take_screenshot
**Steps:**
1. take_snapshot → note baseline state of column headers
2. click(uid) on "Score" column header
3. Wait 300ms
4. take_snapshot → verify ↑ or ↓ indicator on Score header
5. take_screenshot → capture sort indicator
**Expected:** Active sort column shows sort direction arrow (↑ or ↓); inactive columns show no active indicator
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-03: Pagination appears when rows exceed page size
**Source:** `specs/apartment-data-table/spec.md` → "Datatable SHALL paginate when row count exceeds page size" → "Pagination appears when rows exceed page size"
**Interaction type:** visual (verify via snapshot)
**MCP tools:** take_snapshot, evaluate_script, take_screenshot
**Steps:**
1. Ensure > 5 apartments loaded (default page size is 5)
2. evaluate_script → check visible row count ≤ page size
3. take_snapshot → verify pagination controls (Previous/Next, page indicator) exist
4. take_screenshot → capture pagination UI
**Expected:** Pagination controls appear when visible apartments exceed page size; first page shows 5 rows; page indicator shows "Page 1 of N"
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-04: Next/Previous buttons navigate pages
**Source:** `specs/apartment-data-table/spec.md` → "Datatable SHALL paginate when row count exceeds page size" → "Next/Previous buttons navigate between pages"
**Interaction type:** click
**MCP tools:** take_snapshot, click(uid), evaluate_script, take_screenshot
**Steps:**
1. take_snapshot → find "Next" button uid; note first row apartment ID
2. click(uid) on "Next"
3. Wait 300ms
4. evaluate_script → check first row apartment ID changed (new page)
5. take_snapshot → verify "Previous" is enabled, "Next" may be disabled if last page
6. take_screenshot → capture navigation state
**Expected:** Next goes to page 2; Previous returns to page 1; Previous disabled on first page; Next disabled on last page
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

---

## Phase 2 — Scoring Config Panel

### QA-05: Scoring config panel loads and displays current config
**Source:** `specs/scoring-config-panel/spec.md` → "Scoring config panel loads current config on mount" → "Panel shows loaded config"
**Interaction type:** click (open panel), visual
**MCP tools:** take_snapshot, click(uid), take_screenshot, list_network_requests
**Steps:**
1. Navigate to `http://localhost:5173/`
2. take_snapshot → find "Scoring Config" sidebar link uid
3. click(uid) on sidebar link
4. Wait 500ms
5. take_snapshot → verify form fields show budgetMin, budgetMax, bedrooms, etc.
6. evaluate_script → check budgetMin field value is ~2500 (default)
7. list_network_requests → verify `GET /api/scoring` was called
8. take_screenshot → capture config panel with values
**Expected:** Panel opens showing current scoring config values loaded from API; network request confirms GET /api/scoring
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-06: Changing a field triggers debounced save
**Source:** `specs/scoring-config-panel/spec.md` → "Scoring config panel saves on change" → "Field change triggers save"
**Interaction type:** input (fill)
**MCP tools:** take_snapshot, fill(uid, value), evaluate_script, list_network_requests, wait_for
**Steps:**
1. With scoring config panel open, take_snapshot → find budgetMin input uid
2. fill(uid, "3500") → change budget minimum
3. Wait 500ms (debounce + network round-trip)
4. list_network_requests → verify `PUT /api/scoring` was called with updated budgetMin
5. evaluate_script → check input field still shows 3500
6. take_screenshot → capture updated field
**Expected:** After changing budgetMin, PUT /api/scoring fires within 300ms debounce; field value persists
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-07: Importance toggles work (must_have / nice_to_have / dont_care)
**Source:** `specs/scoring-config-panel/spec.md` → "Scoring config panel displays all Scoring fields" → "All fields are editable"
**Interaction type:** click (select dropdown)
**MCP tools:** take_snapshot, click(uid), fill(uid, value), take_screenshot
**Steps:**
1. With scoring config panel open, take_snapshot → find elevatorImportance select uid
2. click(uid) to open select dropdown
3. Wait 100ms
4. take_snapshot → find "nice_to_have" option uid
5. click(uid) on "nice_to_have"
6. Wait 300ms (debounce)
7. take_screenshot → capture changed importance value
**Expected:** Elevator importance changes from "must_have" to "nice_to_have"; save triggers with updated value
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-08: Commute destination time inputs are editable
**Source:** `specs/scoring-config-panel/spec.md` → "Scoring config panel displays all Scoring fields" → "All fields are editable"
**Interaction type:** input (fill)
**MCP tools:** take_snapshot, fill(uid, value), take_screenshot
**Steps:**
1. find commuteArriveByHour input uid
2. fill(uid, "8")
3. Wait 300ms
4. find commuteArriveByMinute input uid
5. fill(uid, "30")
6. Wait 300ms
7. take_screenshot → capture updated commute time
**Expected:** Commute arrive-by time fields accept numeric input; save fires on each change
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

---

## Phase 3 — Map Viewport (POI + route data from API)

### QA-09: Map renders with POI markers from API data
**Source:** `specs/map-api-wiring/spec.md` → "MapViewport fetches map data on mount" → "Map data loads on mount"
**Interaction type:** visual, network
**MCP tools:** take_snapshot, list_network_requests, evaluate_script, take_screenshot
**Steps:**
1. Navigate to `http://localhost:5173/`
2. Wait 2000ms (map initialization + API fetch)
3. list_network_requests → verify `GET /api/map-data` was called
4. evaluate_script → check Leaflet map has marker layers (POI points)
5. take_screenshot → capture map with POI markers
**Expected:** Map loads OSM tiles + POI markers from API; GET /api/map-data is called
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-10: Selecting an apartment updates POI display
**Source:** `specs/map-api-wiring/spec.md` → "Map data refreshes when selected apartment changes" → "Selecting an apartment with stale POI data triggers refresh"
**Interaction type:** click (pin or row)
**MCP tools:** take_snapshot, click(uid), evaluate_script, take_screenshot
**Steps:**
1. With map loaded, take_snapshot → find first apartment row uid
2. click(uid) on apartment row to select it
3. Wait 500ms
4. evaluate_script → check map is centered on selected apartment coordinates
5. take_screenshot → capture map with selected apartment and its POI markers
**Expected:** Selecting apartment re-centers map and shows that apartment's POI markers
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-11: Pin score dials show individual apartment scores
**Source:** `specs/map-viewport-interaction/spec.md` → "Score dials SHALL use temperature color scale" → "All pins show correct individual scores"
**Interaction type:** visual
**MCP tools:** evaluate_script, take_screenshot
**Steps:**
1. evaluate_script → check each map marker has a non-zero score value
2. evaluate_script → verify score values differ between apartments (94, 86, 89, etc.)
3. take_screenshot → capture pins with distinct temperature colors
**Expected:** Each pin shows its apartment's searchFitScore; no pin shows zero/empty; colors vary by score value
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-12: Map label shows "Active" by default and "Filtered view" on change
**Source:** `specs/map-viewport-interaction/spec.md` → "Map viewport SHALL show only functional badges" → "Label shows 'Active' by default and 'Filtered view' on sort/filter change"
**Interaction type:** click (filter), visual
**MCP tools:** take_snapshot, click(uid), take_screenshot
**Steps:**
1. take_snapshot → verify map label says "Active"
2. take_screenshot → capture default Active label
3. take_snapshot → find sidebar filter (e.g., bedroom filter or sort dropdown)
4. click(uid) on a filter to change it
5. Wait 300ms
6. take_snapshot → verify map label now says "Filtered view"
7. take_screenshot → capture Filtered view label
**Expected:** Default: "Active". After filter change: "Filtered view". No other decorative badges present
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

---

## Phase 4 — Refresh UI

### QA-13: Per-row refresh button triggers single apartment refresh
**Source:** `specs/batch-refresh-visible/spec.md` → "Single apartment refresh SHALL be available per row" → "Per-row refresh button"
**Interaction type:** click
**MCP tools:** take_snapshot, click(uid), list_network_requests, evaluate_script, take_screenshot
**Steps:**
1. take_snapshot → find refresh icon on an apartment row
2. click(uid) on refresh icon
3. Wait 1000ms (API call + response)
4. list_network_requests → verify `POST /api/apartments/{id}/refresh` was called
5. evaluate_script → check row's score/value updated (or unchanged if no server-side change)
6. take_screenshot → capture row after refresh
**Expected:** Clicking per-row refresh sends POST to refresh endpoint; loading indicator shown during refresh; row updates with response
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-14: Refresh all visible button triggers batch refresh
**Source:** `specs/batch-refresh-visible/spec.md` → "The application SHALL support batch refresh of all visible apartments" → "User refreshes all visible apartments without selecting checkboxes"
**Interaction type:** click
**MCP tools:** take_snapshot, click(uid), list_network_requests, wait_for, take_screenshot
**Steps:**
1. take_snapshot → find "Refresh all visible" button uid
2. click(uid) on button
3. Wait 1000ms (batch API call)
4. list_network_requests → verify `POST /api/apartments/refresh` was called with visible apartment IDs
5. wait_for("Refresh requested for") → check confirmation message
6. take_screenshot → capture confirmation toast
**Expected:** Batch refresh sends all visible apartment IDs; confirmation message shows count
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

---

## Phase 5 — Telemetry (error boundary)

### QA-15: Error boundary renders fallback UI on unhandled error
**Source:** `specs/api-telemetry-wiring/spec.md` → "Unhandled React errors SHALL report telemetry" → "Unhandled render error sends telemetry"
**Interaction type:** visual (trigger via evaluate_script)
**MCP tools:** evaluate_script, list_network_requests, take_screenshot
**Steps:**
1. evaluate_script → throw an error in a component to trigger error boundary (may require React DevTools or synthetic trigger)
2. Wait 500ms
3. take_snapshot → verify fallback UI "Something went wrong" is displayed
4. list_network_requests → verify `POST /api/telemetry` was called with `flow_name: "runtime_error"`
5. take_screenshot → capture error boundary fallback
6. Navigate reload to reset state
**Expected:** Error boundary catches unhandled errors; sends telemetry with runtime_error flow; displays fallback UI
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

### QA-16: Apartment load fallback sends telemetry
**Source:** `specs/api-telemetry-wiring/spec.md` → "Apartment load failures SHALL report telemetry" → "API load failure sends telemetry"
**Interaction type:** network (simulate via MSW or backend down)
**MCP tools:** navigate_page, list_network_requests, take_screenshot
**Steps:**
1. Stop backend server
2. navigate_page(type=reload) to reload frontend
3. Wait 2000ms (load attempt + fallback)
4. list_network_requests → verify `POST /api/telemetry` was called with `flow_name: "apartment_load"` and `outcome: "fallback"`
5. take_screenshot → capture app in demo/fallback state
6. Restart backend
**Expected:** When API fails, telemetry event sent with apartment_load fallback; app shows demo data
**Actual:** _(filled during execution)_
**Verdict:** PASS / FAIL

---

## Summary

| Phase | Tasks | Description |
|-------|-------|-------------|
| Phase 1 | QA-01 – QA-04 | Data table sort + pagination |
| Phase 2 | QA-05 – QA-08 | Scoring config panel CRUD |
| Phase 3 | QA-09 – QA-12 | Map viewport POI/route from API |
| Phase 4 | QA-13 – QA-14 | Refresh UI (per-row + batch) |
| Phase 5 | QA-15 – QA-16 | Telemetry + error boundary |

**Total:** 16 scenarios to validate via Chrome DevTools MCP
