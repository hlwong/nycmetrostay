# QA Validation Tasks — add-frontend-api-client

**Frontend URL:** http://localhost:5173/  
**Viewport:** Desktop only  

---

### QA-01: API fetch returns unwrapped data in DataTable rows
  Source: `specs/frontend-api-client/spec.md` → "API client returns unwrapped data" → "GET /api/apartments returns apartment list"
  Interaction type: visual (render verification after network request)
  MCP tools: navigate_page, take_snapshot, evaluate_script, take_screenshot, list_network_requests
  Steps:
    1. Navigate to http://localhost:5173/ (ensure backend Docker container is running)
    2. Wait for page load — DataTable renders with apartment rows
    3. chrome_devtools_list_network_requests → verify GET /api/apartments returned HTTP 200
    4. chrome_devtools_take_snapshot → verify all apartment address fields render correctly in table body (uid=*_StaticText entries)
    5. chrome_devtools_evaluate_script → inspect the `data` prop passed to ApartmentDataTable via React component tree inspection (`document.querySelector('table tbody tr td').textContent`)
    6. take_screenshot → capture full page as evidence
  Expected: DataTable displays apartment data fetched from API (not mock). Network log shows GET /api/apartments with status 200. All address, rent, beds, baths values match backend response.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-02: Fallback to demo mode when backend is offline
  Source: `specs/frontend-api-client/spec.md` → "loadApartments fetches from API with localStorage fallback" → "API fails — fallback to demo"
  Interaction type: emulation (network conditions)
  MCP tools: emulate, list_network_requests, take_snapshot, evaluate_script, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ with backend running; verify data loads from API
    2. chrome_devtools_emulate(networkConditions='Offline') → simulate offline network
    3. navigate_page(type=reload) → reload page while offline
    4. Wait 3000ms for fallback logic to trigger
    5. chrome_devtools_list_network_requests → verify GET /api/apartments shows failed/cancelled status
    6. chrome_devtools_take_snapshot → verify DataTable still renders apartment rows (from localStorage demo data)
    7. chrome_devtools_evaluate_script → check that page displays fallback indicator or default apartment count matches demo set size (9 apartments in mock)
    8. take_screenshot → capture offline mode rendering
    9. chrome_devtools_emulate(networkConditions='Fast 4G') → restore network emulation for subsequent tests
  Expected: Page continues to render with demo/mock data after backend becomes unavailable. Zero console errors from failed fetches (handled gracefully). DataTable shows same apartments as mock dataset.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-03: API client classifies errors by status code
  Source: `specs/frontend-api-client/spec.md` → "API client classifies errors by status" → all three error scenarios (400, 404, 500)
  Interaction type: visual (toast/error display after failed mutation)
  MCP tools: take_snapshot, click, list_console_messages, evaluate_script, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ with backend running
    2. chrome_devtools_take_snapshot → identify "Add" button uid in ApartmentDataTable CardFooter
    3. chrome_devtools_click(uid) → open AddApartmentSheet (if applicable; otherwise use a working apartment's Edit button)
    4. Attempt to trigger an API error — either send invalid data via sheet form or stop backend mid-mutation
    5. chrome_devtools_list_console_messages(types=['error']) → verify zero runtime errors in console (API errors are handled, not thrown uncaught)
    6. take_screenshot → capture any toast notification or error banner that appears
  Expected: API errors are caught by the client layer and surfaced as user-facing toasts/banners rather than unhandled exceptions. Console shows zero error/warning messages.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-04: Save apartment mutation succeeds and updates list
  Source: `specs/frontend-api-client/spec.md` → "saveApartment dispatches create or update" → "Create new apartment" (success scenario)
  Interaction type: click + visual verification
  MCP tools: take_snapshot, click, wait_for, evaluate_script, take_screenshot, list_network_requests
  Steps:
    1. Navigate to http://localhost:5173/ with backend running
    2. chrome_devtools_take_snapshot → count initial rows in DataTable (record count)
    3. chrome_devtools_click(uid of "Add" button) → open AddApartmentSheet
    4. Fill apartment form fields via fill/form operations (address, neighborhood, rent, beds, baths)
    5. Submit save action (click save/submit button in sheet)
    6. wait_for text "Apartment added" or similar success toast
    7. chrome_devtools_list_network_requests → verify POST /api/apartments returned HTTP 201 Created
    8. chrome_devtools_take_snapshot → count rows again; should be initial_count + 1
    9. take_screenshot → capture new row in DataTable
  Expected: New apartment appears as a visible row in the DataTable after successful POST. Toast notification confirms success. Network log shows POST with status 201.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-05: Save apartment rollback on API error (mutation fails → state unchanged)
  Source: `specs/frontend-api-client/spec.md` → "saveApartment dispatches create or update" → "Save fails — return optimistic copy with demo source"
  Interaction type: click + visual verification after failure
  MCP tools: take_snapshot, click, evaluate_script, list_network_requests, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ with backend running
    2. chrome_devtools_take_snapshot → count initial rows in DataTable; record the first row's address text
    3. Stop the backend Docker container (or trigger a 409 conflict if duplicate-address validation is active)
    4. Attempt to create or update an apartment via Add/Edit sheet
    5. chrome_devtools_list_network_requests → verify POST/PATCH returned non-2xx status code
    6. chrome_devtools_take_snapshot → count rows; should match initial count (no phantom row added by optimistic mutation)
    7. take_screenshot → capture error toast or notification indicating failure
  Expected: On API failure, the DataTable does not show a new/modified apartment that doesn't exist in the backend. Error state is communicated to user via toast/banner. Row count remains unchanged after failed mutation.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-06: Refresh apartment dispatches domain-specific refresh and updates display
  Source: `specs/frontend-api-client/spec.md` → "refreshApartment dispatches domain-specific refresh" → both success scenarios
  Interaction type: click + visual verification (timestamp update)
  MCP tools: take_snapshot, click, wait_for, evaluate_script, list_network_requests, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ with backend running and pre-enriched apartments loaded
    2. chrome_devtools_take_snapshot → find a map pin or apartment card that shows refresh timestamps (e.g., "X min ago" label)
    3. Trigger apartment refresh (click Refresh button on selected apartment's detail panel; if UI doesn't have explicit refresh yet, verify via evaluate_script the refresh function exists in the hook actions)
    4. wait_for text indicating refresh completion or timestamp update
    5. chrome_devtools_list_network_requests → verify POST /api/apartments/{id}/refresh returned HTTP 200 with domain(s) specified in request body
    6. take_screenshot → capture refreshed state on map/data table
  Expected: Refresh API call is made to the correct endpoint with domains array. Map pins or apartment cards reflect updated enrichment data (e.g., new commute minutes, POI counts). No console errors during refresh flow.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-07: Map viewport displays data from API response
  Source: `specs/frontend-api-client/spec.md` → "fetchMapData retrieves map viewport data" → success scenario
  Interaction type: visual (map rendering after network request)
  MCP tools: navigate_page, take_snapshot, list_network_requests, evaluate_script, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ with backend running and apartments loaded from API
    2. chrome_devtools_take_snapshot → verify Leaflet map container exists (uid=*_generic or leaflet-container reference)
    3. chrome_devtools_list_network_requests → verify GET /api/map-data returned HTTP 200 with response body containing poiPoints array entries
    4. chrome_devtools_evaluate_script → count visible map markers: `document.querySelectorAll('.leaflet-marker-icon').length` — should match number of apartments in viewport
    5. take_screenshot → capture full page showing map pins + DataTable side by side
  Expected: Map renders apartment location pins based on API-fetched coordinates (not mock lat/lng). GET /api/map-data returns valid POI points and route polylines. Marker count matches visible apartments after filtering.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-08: Preferences sync persists to server on save filter set action
  Source: `specs/frontend-api-client/spec.md` → "loadPreferences fetches preferences with fallback and merge" + mutation path
  Interaction type: click (Save Filter Set button)
  MCP tools: take_snapshot, click, list_network_requests, evaluate_script, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ with backend running
    2. chrome_devtools_take_snapshot → identify "Save filter set" button uid in AppSidebar
    3. Apply some filter changes (toggle a checkbox amenity or adjust price range slider)
    4. chrome_devtools_click(uid of "Save filter set" button)
    5. Wait 1000ms for PUT request to complete
    6. chrome_devtools_list_network_requests → verify PUT /api/preferences returned HTTP 200 with body matching the current filter state
    7. navigate_page(type=reload) → reload page fully
    8. take_snapshot → verify previously applied filters are restored (same checkboxes checked, same price range values)
    9. take_screenshot → capture restored state after reload
  Expected: After clicking Save Filter Set, PUT /api/preferences is called with the current filter configuration. After full page reload, all applied filters persist (loaded from API). No data loss between sessions.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL
