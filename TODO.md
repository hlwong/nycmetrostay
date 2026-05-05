# TODO — NYCMetroStay

Last updated: 2026-05-05  
Tracks shipped work, active changes, and remaining gaps. See `openspec list` for canonical change board.

---

## Already Shipped ✅

### From gap audit (2026-04-19 review)

| # | Description | Commit | Status |
|---|-------------|--------|--------|
| F1 | Slider `clampRange` crossover bug — swapped thumbs + no minimum gap enforcement | `a49f9b10` | Done |
| 1 | Frontend review clamp `[-20, +20]` per spec | `ccb927a` | Done |
| 3 | Sort dimension dropdown (score/price/commute/subway/status) | `05702fd` | Done |
| 4 | POI scoring/display timestamp fields in frontend types & blank apartment | `effd9d0` | Done |
| 5 | `createBlankApartment` null→zero for typed number fields | `b8c3280` | Done |
| 7 | Location Fit normalization when commute data is unavailable | `4178bec` | Done |

**Skipped (not a gap):**
- Gap #2: `scanApartment` nil logic already complies with spec.
- Gap #6: Confidence fallback tracking — no "fallback produces result" path exists; counting approach handles spec intent correctly.

### From refactor-frontend-split-app + map-drawer-source-state (2026-05-04)

| Description | Key Commits |
|-------------|-------------|
| Split monolithic App.tsx into AppShell, AppSidebar, MapViewport | `f8f70fcc`, `d684e2b8` |
| Apartment types consolidated into shared `@/types` module | `f8f70fcc` |
| PinScoreDial component with temperature color interpolation | `58f7f04e`, `87c1b09a` |
| ApartmentDataTable with sorting + pagination (tanstack/react-table) | `d684e2b8` |
| AddApartmentSheet view mode with inline edit transition | `371d6f18` |

### From wire-map-interactions + map-viewport-interaction (2026-05-04)

| Description | Key Commits |
|-------------|-------------|
| Leaflet/shadcn-map migration replacing percentage-positioned pins | `371d6f18` |
| Browsing-first interaction: single-click select, empty-space deselect, drag preserves | `371d6f18` |
| Double-click → view mode (click-timing detection with refs) | `af0b514d`, `728a5d25` |
| "+ Compare" button on MapPopup with 3-item cap + toast | `0eb2c18f` |
| Map state labels ("Active" / "Filtered view") | `371d6f18` |
| Score pin fix (individual scores, not all zero) | `371d6f18` |
| Decorative badge bar removed | `371d6f18` |

### From test-frontend-api-layer + other changes

| Description | Key Commits |
|-------------|-------------|
| QA backfill: sidebar filters, workspace, compare sheet, cross-cutting (22 scenarios) | `be3be85b` |
| View-to-edit inline transition bug fix in AddApartmentSheet | `cb3e2dc7` |
| Compare counter badge on collapsed datatable header | `fbafe620` |
| Rename/remove SectionCards bar | `99814d47` |
| RentCast enrichment toggled to optional | `e44813fb` |

---

## Active Changes Board

Run `openspec list` for the canonical JSON view.

| Change | Tasks | State | Scope |
|--------|-------|-------|-------|
| **map-viewport-interaction** | 23/30 | In-progress | Core map interactions (Leaflet migration, select/deselect, view mode, compare). 7 remaining: CSS polish, dark theme, SiteHeader address, verification gate. |
| **poi-visualization-layer** | 0/15 | New (just created) | POI markers, clustering, radius tiers, transit labels, category legend. Split from map-viewport-interaction. |
| ~~stabilize-map-shell-contract~~ | — | Archived obsolete | Shell-contract concern was structurally resolved by the unified props-based apartment identity path in refactored codebase. No separate map data cache exists. |
| **google-maps-handoff** | 0/10 | Not started | Google Maps integration on final selection. |
| **add-operational-observability** | 5/24 | In-progress | Logging, monitoring, backend observability. |

### Stale directories (safe to ignore)
- `openspec/changes/qa-frontend-surface-coverage/` — already archived (`8725fe1a`), only a `qa-screenshots/` folder remains.

---

## Open Gaps

### Quick UI / Display Fixes (low effort)

| ID | Spec Requirement | Current State | Effort |
|----|------------------|---------------|--------|
| **A1** | Soft POI context (parks, restaurants, gyms, etc.) SHOULD remain collapsed by default | All POIs render in a flat grid; no grouping or collapse state. The page copy says "collapsed until you need it" but no mechanism exists. | Low — refactor POI rendering into grouped sections with `<details>` per category. |
| **A2** | Review adjustment labels must match spec exactly: `"Layout / Space Reality"`, `"Building / Common Areas"`, `"Street / Noise / Feel"`, `"Value After Seeing It"` | Labels use correct text in AppDrawer — review mode labels need verification. | Low — audit and fix if needed. |
| **A3** | "Within 10-minute subway threshold" indicator SHALL appear on the board | `withinTenMinSubway` boolean exists but only in subway row cell, not as standalone badge. Spec says it should influence *scoring and display*. | Low — add a pill/badge next to Location Fit row when within-10-min. |
| **A4** | SiteHeader still shows selected apartment address | Task 10.3 in map-viewport-interaction. Should show listing count only (address consolidated to MapPopup). | Low — remove `selectedApartment` from SiteHeader subtitle. |

### Display / UX Improvements (medium effort)

| ID | Spec Requirement | Current State | Effort |
|----|------------------|---------------|--------|
| **B1** | Must-have results: explicit states `"Matches must-haves"`, `"Has unresolved must-haves"`, `"Fails must-have"` | Implemented in `mustHaveLabels` and rendered. Need to verify `Fails must-have` visibility — spec says they should stay visible unless explicitly filtered (separate from workflow `showRejected`). | Medium — audit filter logic; may need a separate `hideMustHaveFailures` toggle. |
| **B2** | Default sort: best available score DESC → rent ASC → commute ASC | Implemented in `compareApartments()`. Rent tiebreaker is ascending (correct). Needs verification with real data. | Low-Medium — verify with demo data. |
| **B3** | Stale display context: when radius changes, scoring inputs remain unchanged | Backend correctly separates scoring vs display caches. Frontend shows stale indicator. Need to trace `handleRefresh` to confirm stale radius doesn't affect scoring. | Low — verification. |

### Backend / Scoring Improvements

| ID | Spec Requirement | Current State | Effort |
|----|------------------|---------------|--------|
| **C1** | Confidence SHALL describe fallback usage — High = without fallback, Medium = used fallback or unresolved, Low = partial/unavailable | `confidence()` counts non-zero major inputs but has no way to know if a result used route-based vs haversine. No `UsedFallback` flag exists in `CommuteResult` structs. | Medium — add `UsedFallback` field to scoring result structs even if always false today. |
| **C2** | Subway line diversity bonus: *"within a 10-minute walk"* only | `lineBand()` has no distance gate — awards 3/2/1 points regardless of walking time. Spec says the bonus applies only within 10-min walk. If subway is >15 min (band=0), `lineBand(3)` still adds +3. | Medium-High — modify `locationFit` or `lineBand` to accept a distance gate. |

### Frontend Type / Data Integrity

| ID | Spec Requirement | Current State | Effort |
|----|------------------|---------------|--------|
| **D1** | `Apartment` interface: numeric fields as `number` (not `number \| null`) | `types.ts` declares `rent`, `bedrooms`, `bathrooms`, `squareFeet` as `number \| null`. Spec wants plain `number` with 0-as-unknown semantics handled in formatting. | Medium — change types, update all consumers, ensure null→0 transitions. |
| **D2** | Frontend `ComputedBreakdown` SHALL include all scoring detail fields | Budget, bedroom, bathroom, sqft, elevator, laundry, dishwasher, doorman, liveInSuper points present in `types.ts`. Verify API response includes them and they flow through. | Low-Medium — trace API → types → rendering for one apartment. |

### Infrastructure / DevEx

| ID | Description | Effort |
|----|-------------|--------|
| **E1** | Add `prettier` as a project dependency (currently only via npx) | Low — `npm install --save-dev prettier` in frontend-v2/ |
| **E2** | Add format scripts to frontend-v2/package.json | Low — `"format": "prettier --write src/**/*.{ts,tsx}"` |
| **E3** | Add `.editorconfig` with consistent line endings and trailing whitespace rules | Low — prevents formatting drift across contributors. |

---

## Priority Summary

### Now
- **map-viewport-interaction verification**: finish remaining 7 tasks (CSS, dark theme, SiteHeader, QA) to archive
- **C2**: Subway line diversity distance gate — scoring math bug affecting real data

### Soon
- **poi-visualization-layer**: implement POI clustering, radius tiers, legend (15 tasks once map-viewport-interaction archives)
- **A3**: 10-min subway threshold badge — spec display requirement
- **B1**: Must-have failures filter audit — verify behavior matches spec

### Later
- **D1**: Frontend numeric field types — type safety improvement
- **A1**: Soft POI collapse
- **google-maps-handoff**: Google Maps integration
- **add-operational-observability**: logging/monitoring
- **E1–E3**: Prettier, format scripts, editorconfig

---

## Notes & Open Questions

1. **Sort dimension dropdown** (commit `05702fd`): All 5 dimensions implemented. Spec also mentions *filtering* — we have toggles for rejected/must-have-failures/shortlisted/toured but no explicit "filter by score range" or "filter by commute time." Is that needed?

2. **Default visible rows**: Spec lists 17 rows including `"tags"`, `"warnings"`, `"shortNote"`. Audit `defaultVisibleRows` vs actual rendering.

3. **Vendor enrichment merge**: `applyVendorSuggestion()` merges imported values — does it properly handle "edit after import" scenario where user values should take precedence? Trace drawer save flow.

4. **Batch refresh**: Spec says refresh applies only to selected apartments — does `refreshApartments` handler correctly pass domain flags per-apartment or globally?

5. **Confidence edge case**: When all three major inputs are available but commute = 71+ min (band=0), confidence is still High because the input exists even though score contribution is zero. Spec: *"all major scoring inputs were available without fallback"* — this seems correct.
