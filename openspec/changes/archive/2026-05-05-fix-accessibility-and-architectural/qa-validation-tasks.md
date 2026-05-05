# QA Validation Tasks — Fix Accessibility and Architectural

## Scope
Desktop-only Chrome DevTools MCP validation for WCAG 1.3.1 compliance (aria-sort, form labels) and pagination state persistence. Infrastructure: `cd frontend-v2 && npm run dev` on localhost:5173.

---

### QA-01: aria-sort Column Headers — Unsorted State

| Step | Action | MCP Tool(s) | Expected Result |
|------|--------|-------------|-----------------|
| 1 | Navigate to http://localhost:5173/ and wait for full render | `navigate_page(type="reload")`, `wait_for(text=["Datatable"])` | Page loads, datatable visible |
| 2 | Take baseline snapshot of table headers | `take_snapshot()` → locate `<th>` elements by text | Table with Rent, Beds, Baths, Sqft, Score columns |
| 3 | Inspect aria-sort attributes on sortable th elements | `evaluate_script(function() { const ths = document.querySelectorAll('th'); return Array.from(ths).map(th => ({text: th.textContent.trim(), 'aria-sort': th.getAttribute('aria-sort')})); })` | Rent→"none", Beds→"none", Baths→"none", Sqft→"none", Score→"none"; Compare and Apartment have null (non-sortable) |
| 4 | Check for console errors/warnings | `list_console_messages(types=["error","warn"])` | Zero messages |

**Verdict:** [ ] PASS / [ ] FAIL  
**Verified by:** _______________  

---

### QA-02: aria-sort Column Headers — Ascending/Descending/Reset Cycle

| Step | Action | MCP Tool(s) | Expected Result |
|------|--------|-------------|-----------------|
| 1 | Click the "Rent" column header (uid from snapshot) | `take_snapshot()` → click Rent th uid | Table sorts ascending (lowest rent first); visual ↑ arrow appears |
| 2 | Verify aria-sort changed to "ascending" | `evaluate_script(function() { const rentTh = [...document.querySelectorAll('th')].find(th => th.textContent.trim().includes('Rent')); return rentTh.getAttribute('aria-sort'); })` | Returns `"ascending"` |
| 3 | Click Rent header again | click same uid | Table sorts descending; visual ↓ arrow appears |
| 4 | Verify aria-sort changed to "descending" | `evaluate_script(function() { const rentTh = [...document.querySelectorAll('th')].find(th => th.textContent.trim().includes('Rent')); return rentTh.getAttribute('aria-sort'); })` | Returns `"descending"` |
| 5 | Click Rent header third time (reset) | click same uid | Table resets to default sort; visual ↕ arrow reappears |
| 6 | Verify aria-sort restored to "none" | `evaluate_script(function() { const rentTh = [...document.querySelectorAll('th')].find(th => th.textContent.trim().includes('Rent')); return rentTh.getAttribute('aria-sort'); })` | Returns `"none"` |

**Verdict:** [ ] PASS / [ ] FAIL  
**Verified by:** _______________  

---

### QA-03: Sort Dropdown Accessible Label

| Step | Action | MCP Tool(s) | Expected Result |
|------|--------|-------------|-----------------|
| 1 | Take snapshot to locate sort trigger | `take_snapshot()` → find combobox element | Combobox with value "Featured first" or similar |
| 2 | Inspect aria-label on the combobox | `evaluate_script(function() { const combo = document.querySelector('[role="combobox"]'); return { 'aria-label': combo.getAttribute('aria-label'), text: combo.textContent.trim().substring(0,30) }; })` | Returns `{ "aria-label": "Sort results", ... }` |

**Verdict:** [ ] PASS / [ ] FAIL  
**Verified by:** _______________  

---

### QA-04: Pagination Persists After Filter Change (Page 1→Filtered)

| Step | Action | MCP Tool(s) | Expected Result |
|------|--------|-------------|-----------------|
| 1 | Reload page to clean state | `navigate_page(type="reload")`, wait for "6 listings" | Page loads with all 6 listings, pagination shows "1/2" with Previous (disabled) and Next buttons |
| 2 | Take snapshot of footer area | `take_snapshot()` → locate pagination buttons by uid | Footer has Previous button, page indicator "1/X", Next button |
| 3 | Click Laundry checkbox to filter | click Laundry checkbox uid (from snapshot) | Listings reduce to 5; "Filtered view" status appears on map |
| 4 | Verify pagination controls still visible | `take_snapshot()` → check footer for buttons and page indicator | Footer still contains Previous/Next buttons AND page indicator text — controls did NOT vanish |
| 5 | Verify Next button is disabled (single page after clamp) | `evaluate_script(function() { const nextBtn = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes('Next')); return nextBtn ? nextBtn.disabled : 'not-found'; })` | Returns `true` (disabled) or the button text indicates single-page state |

**Verdict:** [ ] PASS / [ ] FAIL  
**Verified by:** _______________  

---

### QA-05: Pagination Page Index Clamps Correctly

| Step | Action | MCP Tool(s) | Expected Result |
|------|--------|-------------|-----------------|
| 1 | Click Next to go to page 2 | click Next button uid (from snapshot on fresh load) | Footer shows "2/2", Previous enabled, Next disabled; second set of listings visible |
| 2 | Take snapshot to confirm page 2 data | `take_snapshot()` → verify different apartment rows than page 1 | Table shows a different subset of apartments than what appeared on page 1 |
| 3 | Apply Laundry filter while on page 2 | click Laundry checkbox uid | Filter applied; results shrink to ≤5 items fitting one page |
| 4 | Verify page clamped back to "1/1" or equivalent single-page indicator | `evaluate_script(function() { const spans = [...document.querySelectorAll('span')].filter(s => s.textContent.trim().includes('/')); return spans.map(s => s.textContent.trim()); })` | Page indicator reflects a single page state (e.g., "1/1" or shows clamped to first page) |
| 5 | Verify Previous button is disabled on clamped page 1 | `evaluate_script(function() { const prevBtn = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes('Previous')); return prevBtn ? prevBtn.disabled : 'not-found'; })` | Returns `true` (disabled) — cannot go back from single-page view |

**Verdict:** [ ] PASS / [ ] FAIL  
**Verified by:** _______________  

---

### QA-06: No Console Errors After All Changes

| Step | Action | MCP Tool(s) | Expected Result |
|------|--------|-------------|-----------------|
| 1 | Full page reload | `navigate_page(type="reload")`, wait for full render | Page loads cleanly |
| 2 | Check console for errors and warnings | `list_console_messages(types=["error","warn"])` | Zero error or warning messages |

**Verdict:** [ ] PASS / [ ] FAIL  
**Verified by:** _______________  

---

### QA-07: Lighthouse Accessibility Score No Regression

| Step | Action | MCP Tool(s) | Expected Result |
|------|--------|-------------|-----------------|
| 1 | Run Lighthouse audit on snapshot mode, desktop | `lighthouse_audit(mode="snapshot", device="desktop")` | Accessibility score ≥ 92 (same or better than baseline) |

**Verdict:** [ ] PASS / [ ] FAIL  
**Verified by:** _______________  

---

### QA-08: Amenities Checkboxes Have Accessible Labels

| Step | Action | MCP Tool(s) | Expected Result |
|------|--------|-------------|-----------------|
| 1 | Take snapshot to locate amenity checkbox buttons | `take_snapshot()` → find buttons with role="checkbox" in sidebar accordion | Buttons for Laundry, Elevator, Pets, Doorman checkboxes identified |
| 2 | Inspect each checkbox button's aria-label | `evaluate_script(function() { const labels = ['Laundry','Elevator','Pets','Doorman']; return labels.map(label => { const btns = [...document.querySelectorAll('button[role="checkbox"]')]; for (const b of btns) { if (b.parentElement && b.parentElement.textContent.includes(label)) return {label: label, 'aria-label': b.getAttribute('aria-label'), hasText: !!b.textContent.trim()}; } return {label: label, 'aria-label': null, found: false}; }); })` | Each checkbox button returns `{label: "...", "aria-label": "checkbox, Laundry"} etc.` — all have aria-labels with descriptive text matching the amenity name |

**Verdict:** [ ] PASS / [ ] FAIL  
**Verified by:** _______________  

---

## Summary

| Task ID | Scenario | MCP Tools Used | Status |
|---------|----------|---------------|--------|
| QA-01 | Unsorted aria-sort baseline | evaluate_script, take_snapshot | ☐ |
| QA-02 | Sort cycle (asc/desc/reset) | click ×3, evaluate_script ×3 | ☐ |
| QA-03 | Sort dropdown label | take_snapshot, evaluate_script | ☐ |
| QA-04 | Pagination persists after filter | click, take_snapshot ×2, evaluate_script | ☐ |
| QA-05 | Page index clamps correctly | click (Next), click (filter), evaluate_script ×2 | ☐ |
| QA-06 | Zero console errors | navigate_page(reload), list_console_messages | ☐ |
| QA-07 | Lighthouse accessibility ≥ 92 | lighthouse_audit | ☐ |
| QA-08 | Checkbox aria-labels present | take_snapshot, evaluate_script | ☐ |

**Overall:** All 8 tasks must pass before this change can be archived.
