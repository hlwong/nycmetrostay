# Implementation Guide: scoring-typed-payloads

**Goal**: Move all JSON payload parsing from `scoring.go` into `scanApartment` (data layer). `scoring.Apply` reads typed struct fields instead of parsing JSON strings.

---

## STEP 1: Add typed fields to `models.Apartment`

**File**: `backend/internal/models/models.go`
**Location**: After line ~102 (`VendorSuggestion *VendorResult` field), add these 4 fields:

```go
// Add these 4 lines IMMEDIATELY AFTER the existing VendorSuggestion line:
 CommuteResult        CommuteResult        `json:"-"`
 SubwayScoringResult  SubwayScoringResult  `json:"-"`
 POIScoringResult     POIScoringResult     `json:"-"`
 POIDisplayResult     POIDisplayResult     `json:"-"`
```

**Exact change location**: Find this line in `models.go`:

```go
 VendorSuggestion         *VendorResult `json:"vendorSuggestion,omitempty"`
```

Add the 4 new fields on the next line.

**Verify**: `go build ./backend/...` compiles (will fail until step 2-5 are done — that's expected).

---

## STEP 2: Parse payloads in `scanApartment`

**File**: `backend/internal/data/store.go`
**Function**: `scanApartment` (starts around line 666)

### Step 2a: Add parsing after the existing VendorSuggestion block

Find this block (around line 695-700):

```go
 if strings.TrimSpace(apartment.VendorPayloadJSON) != "" {
  var suggestion models.VendorResult
  if err := json.Unmarshal([]byte(apartment.VendorPayloadJSON), &suggestion); err == nil {
   apartment.VendorSuggestion = &suggestion
  }
 }
```

Add AFTER it (before the `parseNullTime` calls):

```go
 // Parse commute payload
 if strings.TrimSpace(apartment.CommutePayloadJSON) != "" {
  _ = json.Unmarshal([]byte(apartment.CommutePayloadJSON), &apartment.CommuteResult)
 }

 // Resolve subway scoring: dedicated payload, or legacy fallback
 subwayRaw := apartment.SubwayScoringPayloadJSON
 if strings.TrimSpace(subwayRaw) == "" {
  subwayRaw = apartment.SubwayPayloadJSON
 }
 if strings.TrimSpace(subwayRaw) != "" {
  _ = json.Unmarshal([]byte(subwayRaw), &apartment.SubwayScoringResult)
 }

 // Resolve POI scoring: dedicated payload, or legacy fallback
 poiScoringRaw := apartment.POIScoringPayloadJSON
 if strings.TrimSpace(poiScoringRaw) == "" {
  poiScoringRaw = apartment.POIPayloadJSON
 }
 if strings.TrimSpace(poiScoringRaw) != "" {
  _ = json.Unmarshal([]byte(poiScoringRaw), &apartment.POIScoringResult)
 }
 if apartment.POIScoringResult.NearestMinutes == nil {
  apartment.POIScoringResult.NearestMinutes = map[string]int{}
 }

 // Resolve POI display: dedicated payload, or legacy fallback
 poiDisplayRaw := apartment.POIDisplayPayloadJSON
 if strings.TrimSpace(poiDisplayRaw) == "" {
  poiDisplayRaw = apartment.POIPayloadJSON
 }
 if strings.TrimSpace(poiDisplayRaw) != "" {
  _ = json.Unmarshal([]byte(poiDisplayRaw), &apartment.POIDisplayResult)
 }
 if apartment.POIDisplayResult.Counts == nil {
  apartment.POIDisplayResult.Counts = map[string]int{}
 }
 if apartment.POIDisplayResult.NearestMinutes == nil {
  apartment.POIDisplayResult.NearestMinutes = map[string]int{}
 }
```

**Verify**: `go build ./backend/internal/data` compiles.

---

## STEP 2B: Add data-layer test for legacy fallback

**File**: `backend/internal/data/store_test.go`

Add a test function that:

1. Inserts an apartment with only legacy `SubwayPayloadJSON` and `POIPayloadJSON` set
2. Reads it back via `GetApartment` (which calls `scanApartment`)
3. Asserts `apartment.SubwayScoringResult` is populated from legacy `SubwayPayloadJSON`
4. Asserts `apartment.POIScoringResult` is populated from legacy `POIPayloadJSON`
5. Asserts `apartment.POIDisplayResult` is populated from legacy `POIPayloadJSON`

Then inserts another apartment with BOTH dedicated and legacy payloads set (different values), reads back, and asserts the DEDICATED payload wins (not the legacy).

**Verify**: `go test ./backend/internal/data/... -run TestScanApartmentLegacyFallback` passes.

---

## STEP 3: Zero typed fields in `server.go` invalidation functions

**File**: `backend/internal/app/server.go`

### Step 3a: `invalidateAddressDerivedData` (line ~608)

Find the function. Add these lines after the existing JSON clears:

```go
func invalidateAddressDerivedData(apartment *models.Apartment) {
 apartment.AddressNormalized = ""
 apartment.Latitude = 0
 apartment.Longitude = 0
 apartment.VendorPayloadJSON = ""
 apartment.VendorSuggestion = nil
 apartment.VendorRefreshedAt = nil
 apartment.GeocodePayloadJSON = ""
 apartment.GeocodedAt = nil
 apartment.CommutePayloadJSON = ""
 apartment.CommuteRefreshedAt = nil
 apartment.RoutePolylineJSON = ""
 apartment.SubwayScoringPayloadJSON = ""
 apartment.SubwayPayloadJSON = ""
 apartment.SubwayRefreshedAt = nil
 apartment.POIScoringPayloadJSON = ""
 apartment.POIScoringRefreshedAt = nil
 apartment.POIDisplayPayloadJSON = ""
 apartment.POIPayloadJSON = ""
 apartment.POIDisplayRefreshedAt = nil
 apartment.POIRefreshedAt = nil
 // ADD THESE 4 LINES:
 apartment.CommuteResult = models.CommuteResult{}
 apartment.SubwayScoringResult = models.SubwayScoringResult{}
 apartment.POIScoringResult = models.POIScoringResult{}
 apartment.POIDisplayResult = models.POIDisplayResult{}
}
```

### Step 3b: `invalidateForPreferenceChanges` (line ~631)

Find the function. Add to the commute block:

```go
func invalidateForPreferenceChanges(apartment *models.Apartment, previousPrefs, nextPrefs models.Scoring) {
 if previousPrefs.CommuteDestination != nextPrefs.CommuteDestination || previousPrefs.CommuteArriveByHour != nextPrefs.CommuteArriveByHour || previousPrefs.CommuteArriveByMinute != nextPrefs.CommuteArriveByMinute {
  apartment.CommutePayloadJSON = ""
  apartment.CommuteRefreshedAt = nil
  apartment.RoutePolylineJSON = ""
  apartment.CommuteResult = models.CommuteResult{}  // ADD THIS LINE
 }
 if previousPrefs.POIRadiusMiles != nextPrefs.POIRadiusMiles {
  apartment.POIPayloadJSON = ""
 }
}
```

**Verify**: `go build ./backend/internal/app` compiles.

---

## STEP 4: Update `providers.go` to set typed fields alongside JSON writes

**File**: `backend/internal/integrations/providers.go`
**Function**: `(c *Clients) Refresh` (starts around line 187)

### Step 4a: After commute write (around lines 270-275)

Find:

```go
  if commute, err := c.transit.commute(ctx, store, apartment, prefs); err == nil {
   apartment.CommutePayloadJSON = mustJSON(commute)
   apartment.CommuteRefreshedAt = &now
```

Add ONE line after `apartment.CommuteRefreshedAt = &now`:

```go
   apartment.CommuteResult = commute  // ADD THIS LINE
```

### Step 4b: After subway scoring write (around lines 279-285)

Find:

```go
  if subway, err := c.transit.subwayScoring(ctx, store, apartment, apartment.Latitude, apartment.Longitude); err == nil {
   apartment.SubwayScoringPayloadJSON = mustJSON(subway)
   apartment.SubwayPayloadJSON = apartment.SubwayScoringPayloadJSON
   apartment.SubwayRefreshedAt = &now
```

Add ONE line after `apartment.SubwayRefreshedAt = &now`:

```go
   apartment.SubwayScoringResult = subway  // ADD THIS LINE
```

### Step 4c: After POI writes (around lines 287-310)

Find:

```go
 if domainSet[models.RefreshPOI] {
  if scoringPOI, err := c.poi.poiScoring(ctx, apartment.Latitude, apartment.Longitude); err != nil {
   failedDomains = append(failedDomains, string(models.RefreshPOI))
  } else {
   apartment.POIScoringPayloadJSON = mustJSON(scoringPOI)
   apartment.POIScoringRefreshedAt = &now
  }
  if displayPOI, err := c.poi.poiDisplay(ctx, store, apartment, apartment.Latitude, apartment.Longitude, prefs.POIRadiusMiles); err != nil {
   failedDomains = append(failedDomains, string(models.RefreshPOI))
  } else {
   apartment.POIDisplayPayloadJSON = mustJSON(displayPOI)
   apartment.POIDisplayRefreshedAt = &now
   apartment.POIRefreshedAt = &now
  }
 }
```

Add typed field writes INSIDE the success branches:

```go
  } else {
   apartment.POIScoringPayloadJSON = mustJSON(scoringPOI)
   apartment.POIScoringRefreshedAt = &now
   apartment.POIScoringResult = scoringPOI  // ADD THIS LINE
  }
```

And:

```go
  } else {
   apartment.POIDisplayPayloadJSON = mustJSON(displayPOI)
   apartment.POIDisplayRefreshedAt = &now
   apartment.POIRefreshedAt = &now
   apartment.POIDisplayResult = displayPOI  // ADD THIS LINE
  }
```

### Step 4d: Zero typed fields on coordinate change (around lines 252-268)

Find:

```go
 if coordinatesChanged(previousLat, previousLon, apartment.Latitude, apartment.Longitude) {
  apartment.CommutePayloadJSON = ""
  apartment.CommuteRefreshedAt = nil
  apartment.SubwayScoringPayloadJSON = ""
  ...
```

Add these 4 zero-value assignments at the END of the if-block (before the closing `}`):

```go
  apartment.CommuteResult = models.CommuteResult{}
  apartment.SubwayScoringResult = models.SubwayScoringResult{}
  apartment.POIScoringResult = models.POIScoringResult{}
  apartment.POIDisplayResult = models.POIDisplayResult{}
```

**Verify**: `go build ./backend/internal/integrations` compiles.

---

## STEP 5: Update `scoring.Apply` to read typed fields

**File**: `backend/internal/scoring/scoring.go`

### Step 5a: Replace the parsing block (lines 12-16)

**REMOVE** these 5 lines:

```go
 vendor := parseVendor(apartment.VendorPayloadJSON)
 commute := parseCommute(apartment.CommutePayloadJSON)
 subway := parseSubwayScoring(scoringPayloadOrLegacy(apartment.SubwayScoringPayloadJSON, apartment.SubwayPayloadJSON))
 poiScoring := parsePOIScoring(scoringPayloadOrLegacy(apartment.POIScoringPayloadJSON, apartment.POIPayloadJSON))
 poiDisplay := parsePOIDisplay(firstNonEmptyJSON(apartment.POIDisplayPayloadJSON, apartment.POIPayloadJSON))
```

**REPLACE WITH** these 7 lines (vendor becomes a pointer, nil-guarded to prevent panics):

```go
 vendor := apartment.VendorSuggestion
 if vendor == nil {
  var zero models.VendorResult
  vendor = &zero
 }
 commute := apartment.CommuteResult
 subway := apartment.SubwayScoringResult
 poiScoring := apartment.POIScoringResult
 poiDisplay := apartment.POIDisplayResult
```

Then find the `confidence()` call on line ~52 and change it to dereference the pointer:

```go
 apartment.Confidence = confidence(apartment, *vendor, commute, subway, poiScoring)
```

### Step 5b: Remove parsing helper functions (lines 506-565)

**DELETE** these 7 functions entirely. Find each by its exact line in `scoring.go`:

- `func parseVendor` — line 506
- `func parseCommute` — line 512
- `func parseSubwayScoring` — line 518
- `func parsePOIScoring` — line 524
- `func parsePOIDisplay` — line 533
- `func firstNonEmptyJSON` — line 545
- `func scoringPayloadOrLegacy` — line 557

**DELETE**: Select from the start of `func parseVendor` through the closing `}` of `func scoringPayloadOrLegacy` (line ~565). Delete the entire selection.

### Step 5c: Remove `encoding/json` import

Remove this line from the imports at the top:

```go
 "encoding/json"
```

**Verify**: `go build ./backend/internal/scoring` compiles without errors.

---

## STEP 6B: Update `server_test.go` — add typed fields to `seededApartment`

**File**: `backend/internal/app/server_test.go`
**Function**: `seededApartment` (line 336)

Find the `seededApartment` function. After the existing JSON-string field assignments, add typed-field versions of the same data. This is required because after the refactor, `scoring.Apply` reads typed fields (not JSON strings), but the test also calls `scoring.Apply` directly.

**Current code** (lines 351-355):

```go
  SubwayScoringPayloadJSON: `{"nearestMinutes":7,"nearbyLines":2}`,
  POIScoringPayloadJSON:    `{"nearestMinutes":{"grocery":6,"pharmacy":11},"essentialsNearbyCount":3}`,
  POIDisplayPayloadJSON:    `{"radiusMiles":1,"counts":{"grocery":2,"pharmacy":1,"restaurant":10},"nearestMinutes":{"grocery":6,"pharmacy":11,"restaurant":3}}`,
  CommutePayloadJSON:       `{"minutes":38}`,
 }
```

**Add these fields** INSIDE the struct literal (same block, before the closing `}`):

```go
  SubwayScoringResult:  models.SubwayScoringResult{NearestMinutes: 7, NearbyLines: 2},
  POIScoringResult:     models.POIScoringResult{NearestMinutes: map[string]int{"grocery": 6, "pharmacy": 11}, EssentialsNearbyCount: 3},
  POIDisplayResult:     models.POIDisplayResult{RadiusMiles: 1, Counts: map[string]int{"grocery": 2, "pharmacy": 1, "restaurant": 10}, NearestMinutes: map[string]int{"grocery": 6, "pharmacy": 11, "restaurant": 3}},
  CommuteResult:        models.CommuteResult{Minutes: 38},
```

**Important**: Keep the existing `*PayloadJSON` fields — the invalidation tests (`TestAddressAndCommuteChangesInvalidateTargetedCaches`, `TestDisplayRadiusChangeDoesNotChangeLocationFit`) check that JSON strings are cleared. Do NOT remove the JSON string assignments.

Also find `TestScoresRecomputedFromStoredData` (line 409) and add typed field assignments alongside its JSON strings using the same pattern.

**Verify**: `go test ./backend/internal/app/...` — all 4 test functions still pass.

---

## STEP 6C: Update `scoring_test.go`: Replace JSON string assignments with typed field assignments

Find ALL test cases that set apartment payload JSON strings. For each, replace:

**Before pattern** (e.g.):

```go
apartment.CommutePayloadJSON = `{"provider":"route","minutes":25,"summary":"25 min"}`
```

**After pattern**:

```go
apartment.CommuteResult = models.CommuteResult{Provider: "route", Minutes: 25, Summary: "25 min"}
```

Do the same for:

- `SubwayScoringPayloadJSON` / `SubwayPayloadJSON` → `apartment.SubwayScoringResult = models.SubwayScoringResult{...}`
- `POIScoringPayloadJSON` / `POIPayloadJSON` → `apartment.POIScoringResult = models.POIScoringResult{...}`
- `POIDisplayPayloadJSON` / `POIPayloadJSON` → `apartment.POIDisplayResult = models.POIDisplayResult{...}`

### Also for `VendorPayloadJSON`, keep the existing pattern of setting `apartment.VendorSuggestion = &models.VendorResult{...}` directly. Tests may already do this — if any test still sets `VendorPayloadJSON`, replace with `VendorSuggestion`

**Verify**: `go test ./backend/internal/scoring/...` — all tests pass with identical assertions.

---

## STEP 7: Final verification

```bash
go build ./...
go vet ./...
go test ./...
```

All must pass. No new test failures.
