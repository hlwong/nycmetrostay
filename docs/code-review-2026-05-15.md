# Code Review Report — NYCMetroStay-e2e

**Date:** 2026-05-15  
**Reviewer:** pi agent (automated)  
**Scope:** Full backend + frontend repo scan

---

## Executive Summary

The codebase is well-structured with clear separation between backend (Go/SQLite) and frontend (React/Vite). However, there are **17 actionable gaps** across 5 categories. Most critical: scoring math bug (C2), dead code in repo, low test coverage on key modules, and UI spec non-compliance.

---

## 🔴 Critical Gaps

| #                           | Issue                                                                           | Evidence                                                                                    | Impact                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **C2**                      | `lineBand()` gives subway diversity bonus regardless of walking distance        | `scoring.go:360-367` — no distance gate; spec says _"within a 10-minute walk"_ only         | Scoring inflates scores for apartments with 3+ lines but >15min walk. Affects real data accuracy. |
| **C1**                      | Confidence has no `UsedFallback` tracking in result structs                     | `models.go:129-141` — `CommuteResult`, `SubwayScoringResult`, etc. lack fallback flag field | Can't distinguish "route-based" vs "haversine fallback" results; confidence accuracy compromised  |
| **Missing DELETE endpoint** | No `DELETE /api/apartments/{id}` route despite workflow having `deleted` status | `server.go` registers 12 routes but no delete handler                                       | Frontend has `WorkflowDeleted` state but no API to set it                                         |

---

## 🟠 High Priority Gaps

| #                       | Issue                                                                                                                 | Evidence                                                                                                                                                     | Impact                                                                   |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| **A1**                  | POI context display not collapsible — spec says "collapsed until you need it"                                         | `POILegend.tsx` has a collapsible legend but `ApartmentDetailSections.tsx` shows all data flat                                                               | Violates spec requirement; page clutter                                  |
| **A3**                  | No "Within 10-min subway threshold" badge on comparison board                                                         | `apartment-data-table.tsx` — `withinTenMinSubway` field exists but never rendered as a visual indicator                                                      | Spec says this should "influence scoring and display"                    |
| **B1**                  | Must-have failures visibility unclear                                                                                 | TODO.md notes verification needed; filter logic may hide failing apartments entirely                                                                         | Users might miss critical rejection candidates                           |
| **D1**                  | Frontend types declare `number                                                                                        | null` for rent/bedrooms/bathrooms/sqft                                                                                                                       | `types/index.ts:47-50` — Go models use plain `float64`, TS says `number` | **PARTIALLY RESOLVED** — rent is plain `number`; other fields need verification |
| **Filter logic bug**    | `matchesExclusionFilters` — "Walk-ups" checks `doorman !== "yes"` but should also check no elevator for true walk-ups | `useWorkspaceFilters.ts:136`                                                                                                                                 | Incomplete filter definition                                             |
| **Hardcoded filter UI** | FilterPopover/QuickFilterBar transit & exclusion sections are static strings                                          | `FilterPopover.tsx:142-172`, `QuickFilterBar.tsx:108-138` — maps over `["Under 10 min to subway"]` / `["Walk-ups"]` instead of reading from constants/config | Adding new filters requires editing two places                           |

---

## 🟡 Medium Priority Gaps

### Dead Code

| #       | Issue                                                                       | Location                                            |
| ------- | --------------------------------------------------------------------------- | --------------------------------------------------- |
| **DC1** | `section-cards.tsx` — unused component, never imported outside its own file | `frontend-v2/src/components/section-cards.tsx`      |
| **DC2** | `section-cards.test.tsx` — tests a dead component                           | `frontend-v2/src/components/section-cards.test.tsx` |

### Test Coverage Gaps

| #       | Issue                                                           | Stats                                                                                                                                                |
| ------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC1** | Only 18 test files for 80 source files (~22% coverage)          | Ratio of ~1:4.4                                                                                                                                      |
| **TC2** | No tests for backend scoring logic                              | `backend/internal/scoring/scoring.go` (579 lines) — **RESOLVED**: `scoring_test.go` added with 282 lines covering bands, confidence, legacy payloads |
| **TC3** | No tests for core UI components                                 | `FilterPopover`, `QuickFilterBar`, `VendorDataCard`, `ApartmentEditorForm`, `ApartmentViewForm`, `formatting.ts` — all have 0 tests                  |
| **TC4** | `a11y-polish.test.tsx` is the only test file with an a11y focus | No automated accessibility checks beyond basic snapshot                                                                                              |

### UI/UX Issues

| #      | Issue                                                                                                                                    | Evidence                                                                                   |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **U1** | `FilterPopover` accordion has `defaultValue={["amenities"]}` but `QuickFilterBar` Popover doesn't use accordions — inconsistent UX       | Different layout between desktop (Popover) and full-screen (Popover as separate component) |
| **U2** | Slider in `FilterPopover` has no `minStepsBetweenThumbs` to prevent crossover                                                            | `QuickFilterBar` has it but `FilterPopover` doesn't                                        |
| **U3** | Sort dimension dropdown missing "commute" and "subway" options (mentioned in TODO.md as shipped in `05702fd` but only 4 options visible) | FilterPopover shows: Final Score, Search Score, Price low/high — no commute/subway sort    |

---

## 🟢 Low Priority / Tech Debt

| #       | Issue                                                                                           | Location                                                                      |
| ------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **TD1** | No `.editorconfig`                                                                              | Repo root                                                                     |
| **TD2** | No `prettier` dependency in frontend-v2/package.json                                            | Formatting inconsistency risk                                                 |
| **TD3** | `section-cards.tsx` has `SectionCardsProps` type not used anywhere                              | Dead code cleanup                                                             |
| **TD4** | TODO.md item E1–E3 (editorconfig, prettier, format scripts) unaddressed                         | Low effort items from previous audit                                          |
| **TD5** | `providers.go` still 443 lines despite "break-up-providers" change                              | Reduced from ~1,353 → 443 (67% cut) but remains monolithic; goal was 13 files |
| **TD6** | Hardcoded filter strings in two UI components (`["Laundry","Elevator","Doorman","Dishwasher"]`) | Should be constants for single-source-of-truth                                |

---

## 📊 Architecture & Code Quality Metrics

```
Backend:    14 files, ~2,500 lines (scoring.go=579 is largest)
Frontend:   80 source files, ~4,500 lines
Tests:      18 test files (~22% coverage)
Dead Code:  section-cards.tsx + test (only imported by its own test)
```

**Backend API endpoints covered:** 12 routes in `server.go` — missing DELETE apartment.

**Provider refactor status:** `providers.go` at 443 lines, but the `break-up-providers` change was marked complete. Either the file was reduced from 1,353 → 443 but not split further, or the TODO.md's "62 tasks across 13 files" was aspirational but only partially implemented.

---

## 🔍 Newly Identified Gaps (Post-Review)

| #       | Issue                                                             | Evidence                                                                              | Impact                                                            |
| ------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **NG1** | Score normalization defaults to 0 when commute AND subway missing | `scoring.go:85+` — locationFit returns 0 even if essentials score high                | Apartments with no transit data but good essentials get penalized |
| **NG2** | `DisplayContextStale` computed but never rendered in UI           | `ComputedBreakdown.DisplayContextStale` exists (line 179); no frontend usage found    | Users unaware when POI radius changed since last scoring          |
| **NG3** | No tests for filter exclusion logic                               | `useWorkspaceFilters.test.ts` exists but doesn't test `matchesExclusionFilters` path  | Walk-ups filter bug (line 168) would have been caught             |
| **NG4** | Confidence `usedFallback()` decision not serialized to frontend   | Function determines medium vs high confidence but result not exposed in JSON response | Frontend cannot display "why" confidence is medium                |

---

## ✅ What's Working Well

1. **Strong type synchronization** — Go models and TS types are well-aligned in structure
2. **Good separation of concerns** — scoring, store, integrations cleanly separated
3. **Comprehensive POI rendering** — `POILegend.tsx` has color-coded categories with collapsible UI
4. **Filter state persistence** — localStorage with proper fallback handling in `useWorkspaceFilters`
5. **Error boundary + Faro observability** — production-ready error handling layer
6. **Store migration strategy** — `execIfMissingColumn` handles schema evolution gracefully

---

## 📋 Recommended Actions (Priority Order)

1. **C2**: Add `withinMinutes` gate to `lineBand()` scoring — 1 file change
2. **A3**: Add "10-min subway" badge to `apartment-data-table.tsx` transit cell — 5 min component
3. **Delete endpoint**: Add `DELETE /api/apartments/{id}` handler — 20 lines in server.go
4. **D1**: Align TS types to Go (verify bedrooms/bathrooms/sqft fields) — partially resolved
5. **Dead code**: Remove `section-cards.tsx` and `section-cards.test.tsx`
6. **Fix filter bug**: Update "Walk-ups" exclusion to also check `elevator !== "yes"`
7. **Refactor filter strings**: Extract hardcoded arrays to constants/controls
8. **NG2**: Render `DisplayContextStale` in UI when POI radius changed — UX improvement
9. **NG3**: Add tests for `matchesExclusionFilters` path in `useWorkspaceFilters`
10. **NG4**: Serialize confidence `usedFallback()` result to frontend JSON

~~Resolved: TC2 (scoring tests) — `scoring_test.go` added with 282 lines covering bands, confidence, legacy payloads.

---

## 🔍 Specific File References

### Backend

- `backend/internal/scoring/scoring.go` — 579 lines
- `backend/internal/scoring/scoring_test.go` — 282 lines (TC2 RESOLVED)
- `backend/internal/models/models.go` — Confidence structs lack `UsedFallback`
- `backend/internal/integrations/providers.go` — 443 lines (was ~1,353)
- `backend/internal/app/server.go` — 12 registered routes, no DELETE

### Frontend

- `frontend-v2/src/types/index.ts` — D1 PARTIALLY RESOLVED: `rent` is plain `number`; verify bedrooms/bathrooms/sqft
- `frontend-v2/src/components/apartment-data-table.tsx` — missing `withinTenMinSubway` badge
- `frontend-v2/src/hooks/useWorkspaceFilters.ts` — Walk-ups filter incomplete
- `frontend-v2/src/components/FilterPopover.tsx` — hardcoded filter strings
- `frontend-v2/src/components/QuickFilterBar.tsx` — hardcoded filter strings, missing commute/subway sort
- `frontend-v2/src/lib/formatting.ts` — 0 tests
- `frontend-v2/src/components/section-cards.tsx` — **dead code** (never imported)
- `frontend-v2/src/components/section-cards.test.tsx` — tests dead component

---

_Original report: 2026-05-15. Updated: 2026-05-15 with re-evaluation verifying all findings against current codebase. Added NG1-NG4 newly identified gaps. Marked TC2 as RESOLVED (scoring_test.go added with 282 lines). Marked D1 as PARTIALLY RESOLVED (rent is plain `number`). Updated scoring.go line count from 397 → 579._
