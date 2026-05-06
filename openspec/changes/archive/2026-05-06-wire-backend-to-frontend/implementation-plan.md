## wire-backend-to-frontend — Implementation Plan & Pressure Test

### Phase 0: Data Spine (types → client → hook)

**Goal:** Unify the type system, fix the API client, and migrate the data-provider hook
in a single atomic step. After this phase, components receive correct props but won't
compile yet (they still reference legacy field names).

```
         types/index.ts   ← backend types merged in, legacy deleted
              │
    ┌─────────┼─────────┐
    ▼         ▼         ▼
  client   hook.ts   components (still broken — to be fixed in Phase 1)
```

#### Step 0.1: Merge backend.ts into index.ts

```diff
- Delete: src/types/index.ts (legacy Apartment, BedroomFilter, SortFilter, 
         NearbyPOI, POICategory, ApartmentInput)
+ Create: src/types/index.ts = backend.ts contents + ADD exports:
  - BedroomFilter (kept, values unchanged: "all" | "studio" | "1br" | "2br")
  - SortFilter (changed: "final-score" | "search-score" | "price-low" | "price-high")
  - ApartmentInput (new: Omit<ApartmentCreateRequest, never> & { id?: number })
- Delete: src/types/backend.ts
```

**Exports to add:**
- `BedroomFilter` — kept for sidebar compatibility (values: "all", "studio", "1br", "2br")
- `SortFilter` — replaces "featured"/"score" with "final-score"/"search-score"
- `ApartmentInput` — thin alias for form editing
- Remove `APIEnvelope` from public exports (keep internal to client.ts)
- Remove legacy `NearbyPOI`, `POICategory` (map will use `POIPoint`)

#### Step 0.2: Fix api/client.ts

1. **PATCH URL**: `saveApartment(isNew=false)` → `PATCH /api/apartments/{id}`. Add `id: number` parameter.
2. **Add `reviewApartment(id, body: ReviewUpdateRequest)`** — `PATCH /api/apartments/{id}/review`
3. **Double-envelope**: Change return types:
   - `saveApartment`: `Promise<APIEnvelope<Apartment>>` → `Promise<Apartment>`
   - `refreshApartment`: `Promise<APIEnvelope<Partial<Apartment>>>` → `Promise<Apartment>`
   - `loadScoring`: `Promise<APIEnvelope<Scoring>>` → `Promise<Scoring>`
4. **`saveApartmentWithResult`**: Update return type to match corrected `saveApartment`
5. **Hide `APIEnvelope`**: Keep `interface APIEnvelope<T>` internal (not exported from module)
6. **Update imports**: `from "@/types/backend"` → `from "@/types"`

#### Step 0.3: Rewrite useWorkspaceFilters.ts

This is the biggest single change. The hook is the bridge between the API client
and components.

**Imports**: Merge `from "@/types"` + `from "@/types/backend"` → single `from "@/types"`

**State types:**
```diff
- bedrooms: BedroomFilter        ← values stay same, matching logic changes
- sort: SortFilter               ← values change: "featured"→"final-score", "score"→"search-score"
- selectedAmenities: string[]    ← values change: "Doorman"→"doorman", "Laundry"→"laundry", etc.
- selectedTransitFilters: string[] ← shrink to ["Under 10 min to subway"]
- selectedExclusionFilters: string[] ← shrink to ["Walk-ups"]
- selectedId: string | null      → number | null
- apartments: Apartment[]        ← type changes, field accesses change
```

**Filter matchers to rewrite:**

| Function | Change |
|----------|--------|
| `matchesSearch` | `address`→`addressInput`, drop `neighborhood` check |
| `matchesBedrooms` | String matching on `beds` → numeric comparison on `bedrooms`: Studio→`===0`, 1BR→`===1`, 2BR→`>=2` |
| `matchesAmenities` | `amenities: string[]` lookup → feature flag checks: "Laundry"→`laundry!=="none"`, "Elevator"→`elevator==="yes"`, "Doorman"→`doorman==="yes"`, "Dishwasher"→`dishwasher==="yes"`. **Drop "Pets"** |
| `matchesTransitFilters` | String parsing of `transit` field → `computed.nearestSubwayMinutes <= 10`. **Drop "Walkable neighborhood", "Express access"** |
| `matchesExclusionFilters` | Casts to access amenities/note/status → `doorman !== "yes"`. **Drop "No fee only", "Short lease", "Pets required"** |
| `sortApartments` | `a.rent - b.rent` → same (compatible). Add: `final-score` desc fallback |
| `getPriceBounds` | `a.rent` → same (compatible) |
| `getMedianRent` | same |

**Remove all `as Record<string, unknown>` casts** — every field access is now typed.

**localStorage compat**: The saved filter keys (`frontend-v2:workspace-filters`) change
semantics (sort values, amenity names). On next load, old saved data won't match new
enum values. The `readSavedWorkspaceFilters` fallback will reset to defaults — acceptable.

**Hook return value**: `selectedId` changes from `string | null` to `number | null`.
Every consumer of this value needs updating (Phase 1).

---

### Phase 1: Component Migration (one file at a time)

After Phase 0, `tsc --noEmit` will show errors in 16 files. Each component migration
fixes one file. The compiler guides the way.

#### Priority order (dependency-aware):

```
1. mock-apartments.ts          ← delete it (tests now use MSW)
2. PropertyStatsBar.tsx        ← prop type change: beds→bedrooms (number)
3. google-maps-url.ts          ← lat/lng→latitude/longitude, address→addressInput
4. app-sidebar.tsx             ← filter toggles, sort options, BedroomFilter/SortFilter
5. apartment-data-table.tsx    ← all column accessors, status→workflowStatus badges, 
                                 transit formatting, sort, borough extraction
6. MapViewport.tsx             ← Apartment type, lat/lng→latitude/longitude
7. POILegend.tsx               ← POICategory→POIPoint.type
8. AddApartmentSheet.tsx       ← ApartmentDraft field names, form field types
9. CompareSheet.tsx            ← field accesses
10. ApartmentDetailsDialog.tsx ← field accesses
11. App.tsx                    ← selectedId type, hook return type, sort
12. mock-poi-data.ts           ← delete (map wired to API)
```

**Test files** (Phase 1b):
```
13. All .test.tsx files        ← mock Apartment objects → backend shapes
14. All .hook.test.ts files    ← mock Apartment objects → backend shapes  
15. All .test.ts files         ← mock Apartment objects → backend shapes
```

#### Key component changes:

**PropertyStatsBar**: `beds: string` → `bedrooms: number`. Component formats: 
`bedrooms === 0 ? "Studio" : bedrooms === 1 ? "1 BR" : bedrooms + " BR"`.
All callers change from passing `"1 bed"` to `1`.

**apartment-data-table.tsx** — column changes:
```diff
  address column:     apt.address → apt.addressInput (primary)
                      subtitle: extract borough from apt.addressNormalized
  bedrooms column:    apt.beds (string) → apt.bedrooms (number)
                      format: 0→"Studio", 1→"1BR", 2→"2BR", etc.
  status column:      apt.status (text) → apt.workflowStatus (colored badge)
  transit column:     apt.transit (text) → "{computed.nearestSubwayMinutes}m subway / 
                      {computed.commuteMinutes}m commute"
  sort default:       "featured" → "final-score" desc → "search-score" desc
  reviewer column:    drop entirely
```

**app-sidebar.tsx** — filter changes:
```diff
  bedrooms filter:    string labels same, matching logic delegates to hook
  amenities section:  "Pets" toggle removed
                      "Laundry" → laundry (3 states: in_unit, in_building, none)
                      labels stay: "Laundry", "Elevator", "Doorman", "Dishwasher"
  transit section:    shrink to single "Under 10 min to subway"
  exclusions section: shrink to single "Walk-ups"
  total toggles:      11 → 6
  sort dropdown:      "Featured"→"Final Score", "Score"→"Search Score"
```

**AddApartmentSheet.tsx** — form field rewrite:
```diff
  address: string       → addressInput: string
  neighborhood: string  → (removed — extracted from addressNormalized)
  rent: string          → rent: number | ""
  beds: string          → bedrooms: number | ""
  baths: string         → bathrooms: number | ""
  sqft: string          → squareFeet: number | ""
  transit: string       → (removed — computed by backend)
  score: string         → (removed — computed by backend)  
  status: string        → workflowStatus: WorkflowStatus
  note: string          → shortNote: string + detailedNote: string
  amenities: string[]   → individual toggle switches:
                          elevator (yes/no/unknown)
                          laundry (in_unit/in_building/none/unknown)
                          doorman (yes/no/unknown)
                          liveInSuper (yes/no/unknown)
                          dishwasher (yes/no/unknown)
```

**App.tsx**: `selectedId: string | null` → `number | null`. All `id` comparisons become
numeric. Sort default changes.

---

### Phase 2: Map API Wiring

After components compile, wire the map to the API:

1. `MapViewport.tsx`: Import `fetchMapData`, call on mount + apartment selection change
2. Replace `generateMockNearbyPOIs()` call with `MapDataResponse.poiPoints`
3. Update POI marker rendering: `POIPoint {name, type, latitude, longitude, distanceM}`
4. Render route polyline from `RoutePolyline.encoded` (decode with `@mapbox/polyline`)
5. `POILegend.tsx`: Group by `POIPoint.type` instead of `POICategory`
6. Staleness: re-fetch if `POIDisplayRefreshedAt` > 1 hour old

---

### Phase 3: Scoring Config Panel

New component `ScoringConfigPanel.tsx`:

1. Load: `loadScoring()` on mount, fallback to `getDefaultScoring()`
2. Form: budget range, bedrooms, bathrooms, square footage, importance toggles,
   POI radius, commute destination/time
3. Save: `saveScoring()` with 300ms debounce on field change
4. Placement: collapsible section in sidebar or slide-over panel
5. Errors: transient toast on save failure

---

### Phase 4: Refresh UI

1. Per-row refresh button (icon) in `apartment-data-table.tsx`
2. On click: `refreshApartment(id, ["vendor","geocode","commute","subway","poi"])`
3. Loading spinner on row during refresh
4. Batch refresh: wire existing "Refresh all visible" button to `refreshBatch`
5. Confirmation toast on completion

---

### Phase 5: Error Boundary

1. `ErrorBoundary.tsx`: React error boundary component
2. `sendTelemetry()` on caught errors with `flow_name: "runtime_error"`
3. Fallback UI: "Something went wrong" with retry
4. Wrap main app content in `App.tsx`

---

### Phase 6: Test & QA

1. `tsc --noEmit` — zero errors
2. `npx vitest run` — all tests pass
3. `npx biome check --write` — clean
4. `openspec validate --all` — all pass
5. Manual smoke test: backend + frontend, verify CRUD, scoring, map, refresh

---

## Pressure Test

### Risk 1: Hook localStorage incompatibility

**Scenario**: User has old filter state in localStorage with legacy sort values
("featured", "score") and amenity names ("Pets", "Laundry").

**Analysis**: After Phase 0, `readSavedWorkspaceFilters` validates against new enums:
- `sort`: `["final-score","search-score","price-low","price-high"]` — "featured" and "score" fail validation → resets to default "final-score"
- `selectedAmenities`: string array — values like "Pets", "Laundry" are still valid strings. The new `matchesAmenities` function ignores unknown values (no `amenities` array to check against). But "Laundry" still matches the `laundry !== "none"` check. "Pets" has no backend field → **silently no-ops**.
- `selectedTransitFilters`: "Walkable neighborhood" and "Express access" are valid strings. The new `matchesTransitFilters` only has a case for "Under 10 min to subway". Unknown strings hit `default: return true` → **filter is silently ignored**.

**Verdict**: Safe. Old localStorage data degrades gracefully — unrecognized values either
reset to defaults or no-op. The user sees a slightly different filter state on first
load, which is the expected behavior of a migration. **No migration code needed.**

### Risk 2: PropertyStatsBar prop rename breaks 3 callers

**Callers**: `apartment-data-table.tsx`, `CompareSheet.tsx`, `ApartmentDetailsDialog.tsx`

**Current usage**: `<PropertyStatsBar rent="$4,650" beds="1 bed" sqft={720} />`

**New usage**: `<PropertyStatsBar rent="$4,650" bedrooms={1} sqft={720} />`

**Analysis**: All callers are in Phase 1 components. As long as `PropertyStatsBar`
is migrated first (step 1.2 in priority order), the component itself formats the number
to display string. Callers just pass `apartment.bedrooms` (a number). **Safe.**

### Risk 3: PinScoreDial score type compatibility

**Check**: Does `PinScoreDial` take a numeric score and render it the same way
for both legacy `score` and backend `searchFitScore`?

Let me verify...

### Risk 4: AddApartmentSheet form complexity

**Current**: 9 string fields (address, neighborhood, rent, beds, baths, sqft,
transit, score, status, note) + 1 amenities checkbox array.

**New**: 10 fields (addressInput, rent, bedrooms, bathrooms, squareFeet,
workflowStatus, shortNote, detailedNote, listingUrl) + 5 feature toggles
(elevator, laundry, doorman, liveInSuper, dishwasher).

The form needs **input type changes** (string→number for bedrooms/bathrooms/rent/squareFeet),
**text→select** (workflowStatus), **new fields** (detailedNote, listingUrl), and
**checkbox→toggle** (amenities→feature flags).

**Verdict**: This is the most complex single component change. Consider splitting:
- First pass: field rename only (keep string types, add number parsing in submit)
- Second pass: proper typed inputs (number fields, selects, toggles)

### Risk 5: map mock-poi-data.ts deletion

**Current**: `mock-poi-data.ts` exports `generateMockNearbyPOIs()` used by `MapViewport.tsx`
and `POILegend.tsx`. It uses legacy `NearbyPOI` type.

**After Phase 2**: Map is wired to `fetchMapData()`. `mock-poi-data.ts` is dead code.

**Verdict**: Delete it in Phase 1 (step 1.12) — components won't compile until
Phase 2 wires the real data. This is fine; it's a clean break.

### Risk 6: CompareSheet comparison works across old/new fields

**Current**: Compares `score`, `rent`, `beds`, `baths`, `sqft`, `transit`, `address`,
`neighborhood`, `amenities`.

**New**: Compares `searchFitScore`, `rent`, `bedrooms`, `bathrooms`, `squareFeet`,
formatted transit, `addressInput`, borough from `addressNormalized`, feature flags.

**Analysis**: The comparison logic uses the same patterns (render both apartments side
by side). Field names change but the structure is identical. **Safe.**

### Risk 7: Test data explosion

19 test files create mock `Apartment` objects. After type unification, all of them
need backend-shaped objects. That's potentially hundreds of lines of test data changes.

**Mitigation**: Create a shared `createMockApartment(overrides?)` factory in a test
utility file. Each test imports it with minimal overrides instead of constructing
full objects. This also makes future backend field additions easier.

### Risk 8: Biome lint errors from Phase 0

The data spine files (types/index.ts, api/client.ts, hook) are clean. Phase 1
components may trigger Biome lint warnings — but pre-commit is warn-only for lint.

**Verdict**: Not a blocker. Fix lint warnings opportunistically.

### Risk 9: MSW handler — PATCH method mismatch

**Current MSW**: `http.patch(".../api/apartments/:id", ...)` — already fixed from the
tsc fix session. Seed data is backend-shaped. Map-data handler returns `MapDataResponse`.

**After Phase 0**: `saveApartment` sends `PATCH /api/apartments/{id}`. MSW handler
matches `:id` param. **Compatible.**

**Verdict**: Already in sync. No MSW changes needed in this plan.

### Risk 10: openspec validate breaks mid-implementation

We're modifying files that have spec requirements. But `openspec validate` checks
the spec artifacts, not the implementation. **Safe** — specs are already written.

---

## Summary

| Phase | Files | Risk | Duration estimate |
|-------|-------|------|-------------------|
| 0: Data Spine | 3 core files | Moderate — one atomic change | ~30 min |
| 1: Components | 16 files | Low per file, high in aggregate | ~90 min |
| 2: Map Wiring | 3 files | Low (already have handler) | ~20 min |
| 3: Scoring Panel | 1 new file | Low (new component) | ~20 min |
| 4: Refresh UI | 1 file + 1 new | Low (small addition) | ~15 min |
| 5: Error Boundary | 1 new file + App.tsx | Low (standard pattern) | ~10 min |
| 6: Test & QA | verification only | Low | ~10 min |

**Total: ~3.5 hours of implementation, dominated by Phase 1 component migration.**

### Critical Path

```
Phase 0 ──► Phase 1 (components, dependency-order) ──► Phase 2-5 (parallelizable)
              ▲
              └── BLOCKER: nothing compiles until data spine is done
                          nothing renders until all components done
```

### Decision Points Requiring Confirmation

1. **PropertyStatsBar**: Change prop from `beds: string` to `bedrooms: number` or keep string and format at caller?
   → Recommendation: `bedrooms: number`, format inside component

2. **AddApartmentSheet**: Single pass (full rewrite) or two passes (rename then type)?
   → Recommendation: single pass — the form is small, just do it

3. **Test mock factory**: Worth the overhead of a shared utility?
   → Recommendation: yes, create `src/test-utils/mockApartment.ts` during Phase 1

4. **SortFilter values**: `"final-score" | "search-score"` or shorter like `"final" | "search"`?
   → Recommendation: `"final-score" | "search-score"` — explicit, self-documenting
