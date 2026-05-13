# QA Validation Tasks — fix-rentcast-enrichment

**Change:** fix-rentcast-enrichment
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only (no mobile emulation needed)
**Generated:** 2026-05-12
**Tool inventory:** 25 Chrome DevTools MCP tools (see `openspec/QA-mcp-tool-survey.md`)

---

## Phase 1 — VendorDataCard Rendering & Data Display

### QA-01: Vendor card visible with full enrichment data

**Source:** `specs/vendor-data-display/spec.md` → "Vendor data card in apartment detail" → "Vendor card visible when data exists"
**Interaction type:** visual verification
**MCP tools:** navigate_page, take_snapshot, take_screenshot, evaluate_script
**Steps:**

1. Navigate to `http://localhost:5173/`
2. Take snapshot → verify an apartment with vendor data is visible in the DataTable
3. Click on the apartment row to open detail view / sidebar
4. `wait_for` text "Listing Data" (timeout 5000ms)
5. Take snapshot → verify "Listing Data" card is in the a11y tree
6. `evaluate_script` → verify `vendorSuggestion` is non-null and `rent > 0` in the card DOM
7. Take screenshot → capture card with rent, beds, bathrooms, square footage visible
   **Expected:** A "Listing Data" card is visible displaying rent estimate, beds, bathrooms, and square footage
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

### QA-02: Rent display with range formatting

**Source:** `specs/vendor-data-display/spec.md` → "Rent estimate display with range" → "Rent with range displayed"
**Interaction type:** formatting verification
**MCP tools:** navigate_page, take_snapshot, evaluate_script, take_screenshot
**Steps:**

1. Navigate to `http://localhost:5173/` (or reload if already loaded)
2. Ensure mock apartment data includes `vendorSuggestion` with `rent: 3200, rentRangeLow: 3100, rentRangeHigh: 3350`
3. Take snapshot → find the "Listing Data" card
4. `evaluate_script` → check that `rent` is formatted with comma (e.g., "$3,200") and range text exists
5. Take screenshot → capture rent formatting
   **Expected:** Rent displayed as "$3,200" with range "$3,100 – $3,350" in secondary text
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

### QA-03: Rent display without range

**Source:** `specs/vendor-data-display/spec.md` → "Rent estimate display with range" → "Rent without range"
**Interaction type:** formatting verification
**MCP tools:** navigate_page, take_snapshot, evaluate_script, take_screenshot
**Steps:**

1. Ensure mock apartment data includes `vendorSuggestion` with `rent: 2800, rentRangeLow: 0, rentRangeHigh: 0`
2. Navigate to that apartment's detail view
3. Take snapshot → find the "Listing Data" card
4. `evaluate_script` → verify range text is absent; only the primary rent value ("$2,800") is shown
5. Take screenshot → capture rent without range
   **Expected:** "$2,800" displayed with no range text
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

### QA-04: Property features rendered from JSON + yearBuilt from field

**Source:** `specs/vendor-data-display/spec.md` → "Property features display" → "Features rendered from JSON"
**Interaction type:** parsing + rendering verification
**MCP tools:** take_snapshot, evaluate_script, take_screenshot
**Steps:**

1. Navigate to an apartment with `vendorSuggestion.yearBuilt: 1973` and `featuresJson` containing `{"floorCount": 1, "garage": true, "garageSpaces": 2, "pool": true}`
2. Take snapshot → find the "Listing Data" card features section
3. `evaluate_script` → verify "Year Built: 1973" is displayed (from `yearBuilt` field, not from `featuresJson`)
4. `evaluate_script` → verify features from JSON are rendered: "Floors: 1", "Garage: 2 spaces", "Pool: Yes"
5. Take screenshot → capture features section
   **Expected:** "Year Built: 1973" from field; "Floors: 1", "Garage: 2 spaces", "Pool: Yes" from parsed JSON
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

### QA-05: Source attribution displayed

**Source:** `specs/vendor-data-display/spec.md` → "Source attribution" → "Source attribution displayed"
**Interaction type:** text rendering verification
**MCP tools:** take_snapshot, take_screenshot
**Steps:**

1. Navigate to an apartment with vendor data
2. Take snapshot → verify "Powered by RentCast" text is present in the card
3. `evaluate_script` → verify the text is rendered with muted/small styling (check computed font-size or CSS class)
4. Take screenshot → capture attribution
   **Expected:** "Powered by RentCast" text at bottom of card in muted styling
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

---

## Phase 2 — Conditional Rendering & Edge Cases

### QA-06: Vendor card hidden when no vendorSuggestion

**Source:** `specs/vendor-data-display/spec.md` → "Vendor data card in apartment detail" → "Vendor card hidden when no data"
**Interaction type:** conditional rendering
**MCP tools:** navigate_page, take_snapshot, evaluate_script, take_screenshot
**Steps:**

1. Navigate to an apartment with `vendorSuggestion === null` (or `undefined`)
2. Take snapshot → verify NO "Listing Data" card exists in the a11y tree
3. `evaluate_script` → confirm no element with "Listing Data" text exists in DOM
4. Take screenshot → capture apartment detail without vendor card
   **Expected:** No vendor data card rendered; no empty card placeholder
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

### QA-07: Vendor card shows partial data (rent = 0)

**Source:** `specs/vendor-data-display/spec.md` → "Vendor data card in apartment detail" → "Vendor card shows partial data gracefully"
**Interaction type:** conditional rendering + formatting
**MCP tools:** evaluate_script, take_snapshot, take_screenshot
**Steps:**

1. Navigate to an apartment with `vendorSuggestion` where `rent === 0` but `bedrooms`/`bathrooms`/`squareFeet` > 0
2. Take snapshot → verify "Listing Data" card IS rendered
3. `evaluate_script` → verify rent displays as "—" or "N/A"
4. `evaluate_script` → verify beds/baths/sqft are still displayed with their values
5. Take screenshot → capture partial data card
   **Expected:** Card renders with beds/baths/sqft; rent shows "—" or "N/A"
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

### QA-08: Empty features JSON not rendered

**Source:** `specs/vendor-data-display/spec.md` → "Property features display" → "Empty features handled"
**Interaction type:** conditional rendering
**MCP tools:** take_snapshot, evaluate_script, take_screenshot
**Steps:**

1. Navigate to an apartment with `vendorSuggestion.featuresJson === ""` or `null`
2. Take snapshot → verify no "Features" label or feature list appears in the card
3. `evaluate_script` → confirm features section DOM element is absent or empty
4. Take screenshot → capture card without features section
   **Expected:** No "Features" label or empty list rendered
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

### QA-09: Malformed features JSON handled gracefully

**Source:** `specs/vendor-data-display/spec.md` → "Property features display" → "Malformed features JSON handled"
**Interaction type:** error handling
**MCP tools:** take_snapshot, evaluate_script, take_screenshot
**Steps:**

1. Navigate to an apartment with `vendorSuggestion.featuresJson = "{invalid json"`
2. Take snapshot → verify the "Listing Data" card IS rendered (no component crash)
3. `evaluate_script` → confirm features section DOM element is absent (malformed JSON suppressed)
4. Take screenshot → capture card without features section but with other data intact
   **Expected:** Card renders normally; features section absent; no crash
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

---

## Phase 3 — Console & Network Hygiene

### QA-10: No console errors during vendor card render

**Source:** All vendor-data-display specs → general quality
**Interaction type:** console verification
**MCP tools:** list_console_messages
**Steps:**

1. Navigate to an apartment with vendor data and let the card render
2. `list_console_messages(types=["error", "warn"])` → verify zero errors/warnings
3. If errors appear → `get_console_message(msgid)` for each to diagnose
   **Expected:** Zero console errors or warnings related to VendorDataCard
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

### QA-11: Network request for apartment includes vendorSuggestion

**Source:** All vendor-data-display specs → API contract
**Interaction type:** network verification
**MCP tools:** list_network_requests
**Steps:**

1. Navigate to `http://localhost:5173/`
2. `list_network_requests(resourceTypes=["fetch", "xhr"])` → find the GET /api/apartments request
3. `get_network_request(reqid)` → inspect response body
4. Verify `vendorSuggestion` field is present in the JSON response for apartments that have been enriched
   **Expected:** API response includes `vendorSuggestion` with populated fields
   **Actual:** _(filled during execution)_
   **Verdict:** PASS / FAIL

---

**Total tasks:** 11 scenarios across 3 phases
**Phase 1 (Rendering & Display):** QA-01 through QA-05 (5 tasks)
**Phase 2 (Edge Cases):** QA-06 through QA-09 (4 tasks)
**Phase 3 (Hygiene):** QA-10 through QA-11 (2 tasks)
