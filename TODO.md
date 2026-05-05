# TODO — NYCMetroStay

Gap audit results from spec-vs-implementation review (2026-04-19).  
Sorted by effort and impact. See commit log for already-shipped fixes.

---

## Already Shipped ✅

| # | Description | Commit | Status |
|---|-------------|--------|--------|
| F1 | Slider `clampRange` crossover bug — swapped thumbs + no minimum gap enforcement | `a49f9b10` | Done |
| 1 | Frontend review clamp `[-20, +20]` per spec | `ccb927a` | Done |
| 3 | Sort dimension dropdown (score/price/commute/subway/status) | `05702fd` | Done |
| 4 | POI scoring/display timestamp fields in frontend types & blank apartment | `effd9d0` | Done |
| 5 | `createBlankApartment` null→zero for typed number fields | `b8c3280` | Done |
| 7 | Location Fit normalization when commute data is unavailable | `4178bec` | Done |

| QA1 | QA backfill: sidebar filters, workspace, compare sheet, cross-cutting (22 scenarios) | `be3be85b` | Done |
- Gap #2: `scanApartment` nil logic already complies with spec.
- Gap #6: Confidence fallback tracking — no "fallback produces result" path exists in codebase; counting approach handles the spec's intent correctly.

---

## Open Gaps

### Quick UI / Display Fixes (low effort)

| ID | Spec Requirement | Current State | Effort |
|----|------------------|---------------|--------|
| **F1** | Slider thumbs: first ≤ second always, minimum gap = step | `clampRange()` had two bugs: (1) when first crossed past second, the return expression swapped both thumbs instead of just preventing the cross; (2) no minimum gap enforcement when thumbs were within step but not yet crossed. **Fixed** — split into two independent checks: swap on cross, push second forward on gap violation. | Low — fixed in `frontend-v2/src/components/ui/slider.tsx` |

---

### Quick UI / Display Fixes (low effort)

| ID | Spec Requirement | Current State | Effort |
|----|------------------|---------------|--------|
| **A1** | Soft POI context (parks, restaurants, gyms, museums, etc.) SHOULD remain collapsed by default | All POIs render in a flat grid; no grouping or collapse state for "soft" categories. The page copy says "collapsed until you need it" but there's no mechanism to implement this. | Low — refactor POI rendering section (App.tsx ~line 790) into grouped sections with `<details>` per category group. |
| **A2** | Review adjustment labels must match spec exactly: `"Layout / Space Reality"`, `"Building / Common Areas"`, `"Street / Noise / Feel"`, `"Value After Seeing It"` | Labels in AppDrawer use correct text but review rating UI uses a generic label format — verify they display the exact spec strings. | Low — audit and fix if needed. |
| **A3** | "Within 10-minute subway threshold" indicator SHALL appear on the board | Implemented (`withinTenMinSubway` boolean) but only visible in the `subway` row cell, not as a standalone score signal or badge. Spec says: *"indicate whether nearest subway access is within a 10-minute walk, and that 10-minute threshold SHALL influence scoring **as well as display**."* | Low — add a small pill/badge next to Location Fit row when within-10-min. |

### Display / UX Improvements (medium effort)

| ID | Spec Requirement | Current State | Effort |
|----|------------------|---------------|--------|
| **B1** | Must-have results displayed as explicit states: `"Matches must-haves"`, `"Has unresolved must-haves"`, `"Fails must-have"` | Implemented in `mustHaveLabels` and rendered. However, `Fails must-have` apartments are hidden by default when `showRejected=false` — spec says they should stay visible unless explicitly filtered. Need to verify filter logic separates rejected workflow status from fails-must-have state. | Medium — audit filter logic; may need a separate `hideMustHaveFailures` toggle (distinct from `showRejected`). Currently the spec wants must-have failures shown by default, which seems already true since `mustHaveState !== "rejected"`. Verify. |
| **B2** | Default sort: best available score DESC → rent ASC → commute ASC | Implemented in `compareApartments()` and `getSortComparator("score")`. However, the spec says *"lower rent as first tie-breaker"* — current implementation uses `leftRent - rightRent` which is ascending (correct). Commute tiebreaker also ascending. This looks correct but needs verification with real data. | Low-Medium — add integration test or visual check with demo data. |
| **B3** | Stale display context: when radius changes, scoring inputs remain unchanged | Backend correctly separates scoring vs display caches (`poiScoringPayloadJSON` vs `POIDisplayPayloadJSON`). Frontend shows stale indicator via `renderContextFreshness()`. However, there's no guard preventing a user from *scoring* with stale data — the spec says Location Fit must not change when radius changes. The backend already does this (scoring reads scoring payload, display reads display payload), so it should be fine. | Low — verify by tracing `handleRefresh` to confirm stale radius doesn't affect scoring fields. |

### Backend / Scoring Improvements

| ID | Spec Requirement | Current State | Effort |
|----|------------------|---------------|--------|
| **C1** | Confidence SHALL describe fallback usage (not just completeness) — High = without fallback, Medium = used fallback or unresolved, Low = partial/unavailable | `confidence()` counts non-zero major inputs but has no way to know if a result came from route-based vs haversine. In practice there's no "haversine produces result" path, so this is moot for now. However, the spec explicitly calls out "fallback usage." Consider adding a `UsedFallback` flag to `CommuteResult`, `SubwayScoringResult`, `POIScoringResult` structs even if always false today. | Medium — adds fields to models + scoring layer. Good hygiene but low urgency. |
| **C2** | Subway line diversity bonus: *"within a 10-minute walk"* only | Current `lineBand()` has no distance gate — it awards 3/2/1 points regardless of walking time. Spec says the 3-line, 2-line, 1-line bands apply *only* when nearest subway is within 10 minutes. Need to check if `subwayTimeBand` already gates this (it returns 6 for 9-10 min, so technically yes — a subway >15 min gets 0 points and lineBand would add to it). The bug: if subway walking time = 14 min (band=1), lineBand(3) still adds +3. Spec says this bonus only applies within 10-min walk. | Medium-High — modify `locationFit` or `lineBand` to accept a distance gate parameter, or add the check inline in `locationFit`. Affects scoring math. |
| **C3** | Essentials redundancy: *"within a fixed scoring window"* (not route-based) | Implemented via `EssentialsNearbyCount` from POI display payload using haversine proximity in Overpass query (`around:meters`). This is correct per spec — redundancy uses fixed window, not routing. No gap here. | N/A — already compliant. Verify by reading providers.go to confirm the scoring radius is fixed (not user-configurable). |

### Frontend Type / Data Integrity

| ID | Spec Requirement | Current State | Effort |
|----|------------------|---------------|--------|
| **D1** | `Apartment` interface: numeric fields declared as `number` (not `number \| null`) matching backend float64 with default 0 | `types.ts` declares `rent`, `bedrooms`, `bathrooms`, `squareFeet` as `number \| null`. Spec says they should be `number`. The frontend treats 0 as "unknown" via formatCurrency/formatCount. This is a type mismatch — the spec wants them typed as plain `number`, and 0 semantics handled in formatting functions. | Medium — change type declarations, update all consumers (App.tsx ~200 references), ensure null→0 transitions work correctly throughout the data pipeline. |
| **D2** | Frontend `ComputedBreakdown` SHALL include all scoring detail fields | Implemented: budgetPoints, bedroomPoints, bathroomPoints, squareFootagePoints, elevatorPoints, laundryPoints, dishwasherPoints, doormanPoints, liveInSuperPoints are present in `types.ts`. However, these fields are only populated after backend scoring runs — verify the API response includes them and they flow through to frontend. | Low-Medium — trace API → types → rendering for one apartment with full scoring data. Check demo data matches. |

### Infrastructure / DevEx

| ID | Description | Effort |
|----|-------------|--------|
| **E1** | Add `prettier` as a project dependency (currently only available via npx on-demand) | Low — run `npm install --save-dev prettier` in frontend/ and add `.prettierrc` config. |
| **E2** | Add format scripts to frontend/package.json (`"format": "prettier --write src/**/*.{ts,tsx}"`) | Low — mirrors the golang-format skill's intent for manual use. |
| **E3** | Add `.gitattributes` or `.editorconfig` with consistent line endings and trailing whitespace rules | Low — prevents formatting drift across contributors. |

---

## Priority Summary

### Now (blocking spec compliance)
- **F1**: Slider `clampRange` crossover bug — thumbs swap on drag-past, no minimum gap enforcement
- **A1**: Soft POI collapse — user-visible feature gap
- **B5**: Sort tiebreaker verification with demo data  
- **C2**: Subway line diversity distance gate — scoring math bug

### Soon (nice-to-have polish)
- **D1**: Frontend numeric field types — type safety improvement
- **A3**: 10-min subway threshold badge — spec display requirement
- **B1**: Must-have failures filter audit — verify behavior matches spec

### Later (hygiene / infrastructure)
- **C1**: Confidence fallback flag — future-proofing
- **E1–E3**: Prettier, format scripts, editorconfig — devex improvements

---

## Notes & Open Questions

1. **Sort dimension dropdown** (commit 05702fd): The spec says *"sorting or filtering apartments by useful comparison dimensions including: score, price, commute, subway access, workflow state"*. We implemented all five. But the spec also mentions *filtering* — we have filter toggles for rejected/must-have-failures/shortlisted/toured but no explicit "filter by score range" or "filter by commute time". Is that needed?

2. **Default visible rows**: Spec lists 17 rows including `"tags"`, `"warnings"`, `"shortNote"`. Are all of these rendered in the comparison board? Need to audit `defaultVisibleRows` vs actual rendering.

3. **Vendor enrichment flow**: Spec says *"user-confirmed values SHALL take precedence over imported values"* and *"refresh vendor enrichment only when user explicitly requests."* The current implementation has `applyVendorSuggestion()` which merges, but does it properly handle the "edit after import" scenario? Need to trace the drawer save flow.

4. **Batch refresh**: Spec says *"user selects multiple apartments... application refreshes external data for only that selected set"* — we have a "Refresh Selected" button. Does it correctly pass domain flags per-apartment or globally? Check `refreshApartments` API handler.

5. **Confidence edge case**: When all three major inputs are available but commute = 71+ min (band=0), confidence is still High because the input exists even though the score contribution is zero. Is this correct per spec? *"all major scoring inputs were available without fallback"* — yes, it was available. The zero is a legitimate score, not missing data. This seems fine.
