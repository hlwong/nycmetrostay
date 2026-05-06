## 1. Type Unification

- [ ] 1.1 Merge `src/types/backend.ts` into `src/types/index.ts`: copy all backend types (Apartment, Scoring, ComputedBreakdown, POIContext, VendorResult, etc.), enums (WorkflowStatus, MustHaveState, Confidence, etc.), and request types
- [ ] 1.2 Replace legacy `Apartment` type in `src/types/index.ts` with the merged backend `Apartment` type
- [ ] 1.3 Add `ApartmentInput` type derived from `ApartmentCreateRequest` fields (union of create + id for edit mode)
- [ ] 1.4 Delete `src/types/backend.ts`
- [ ] 1.5 Update all imports from `@/types/backend` to `@/types` across all consumer files
- [ ] 1.6 Run `tsc --noEmit` and fix type errors caused by the merge

## 2. API Client Fixes

- [ ] 2.1 Fix `saveApartment(isNew=false)`: change URL from `PATCH /api/apartments` to `PATCH /api/apartments/${id}` — add `id` parameter to function signature
- [ ] 2.2 Add `reviewApartment(id, body)` function calling `PATCH /api/apartments/{id}/review`
- [ ] 2.3 Fix double-envelope return types: change `saveApartment` return from `Promise<APIEnvelope<Apartment>>` to `Promise<Apartment>`
- [ ] 2.4 Fix double-envelope return types: change `refreshApartment` return from `Promise<APIEnvelope<Partial<Apartment>>>` to `Promise<Apartment>`
- [ ] 2.5 Fix double-envelope return types: change `loadScoring` return from `Promise<APIEnvelope<Scoring>>` to `Promise<Scoring>`
- [ ] 2.6 Update `saveApartmentWithResult` return type to match corrected `saveApartment` return type
- [ ] 2.7 Remove unused `APIEnvelope` export (keep internal to the module only)
- [ ] 2.8 Run `tsc --noEmit` and fix any type errors in client.ts

## 3. MSW Handler Rewrite

- [ ] 3.1 Replace seed apartment data with Go-model-shaped objects using backend field names (id: number, addressInput, rent, bedrooms, bathrooms, squareFeet, searchFitScore, workflowStatus, computed, etc.)
- [ ] 3.2 Fix PATCH handler: change URL from `/api/apartments` to `/api/apartments/:id`, match by :id param
- [ ] 3.3 Fix batch refresh handler: return `{ results: RefreshResultItem[] }` shape instead of `{ apartmentId, newScore }`
- [ ] 3.4 Fix map-data handler: return `MapDataResponse` shape with `POIPoint[]` and `RoutePolyline`
- [ ] 3.5 Add `PATCH /api/apartments/:id/review` handler returning updated apartment
- [ ] 3.6 Add `POST /api/apartments/:id/refresh` handler returning refreshed apartment
- [ ] 3.7 Run existing tests: `npx vitest run` — fix any test failures from mock shape changes

## 4. Hook Migration (useWorkspaceFilters)

- [ ] 4.1 Update filter matchers: `matchesSearch` uses `addressInput` instead of `address`; remove `neighborhood` check
- [ ] 4.2 Update `matchesBedrooms`: change from string matching (`"Studio"`, `"1 bed"`) to numeric comparison (`bedrooms === 0`, `bedrooms === 1`, `bedrooms >= 2`)
- [ ] 4.3 Update `matchesAmenities`: change from `amenities: string[]` to feature flag checks — "Laundry"→`laundry !== "none"`, "Elevator"→`elevator === "yes"`, "Doorman"→`doorman === "yes"`, "Dishwasher"→`dishwasher === "yes"`. Drop "Pets" filter (no backend field)
- [ ] 4.4 Update `matchesTransitFilters`: keep only "Under 10 min to subway" → `computed.nearestSubwayMinutes <= 10`. Drop "Walkable neighborhood" and "Express access" (no structured backend data)
- [ ] 4.5 Update `matchesExclusionFilters`: keep only "Walk-ups" → `doorman !== "yes"`. Drop "No fee only", "Short lease", "Pets required" (no structured backend data)
- [ ] 4.6 Update `sortApartments`: sort by `searchFitScore` instead of `score`
- [ ] 4.7 Update `getPriceBounds` and `getMedianRent`: use `rent` (unchanged field name)
- [ ] 4.8 Update `saveApartment` in hook: flatten legacy shape mapping — send `ApartmentCreateRequest`/`ApartmentUpdateRequest` directly; remove `as unknown as` casts
- [ ] 4.9 Update `id` handling: change from `string` IDs to `number` IDs throughout (state, selections, comparisons)
- [ ] 4.10 Wire telemetry: add `sendTelemetry` calls in `loadApartments` failure and `saveApartment` failure catch blocks
- [ ] 4.11 Run hook tests: `npx vitest run src/hooks/` — fix failures

## 5. Component Migration (Field Name Updates)

- [ ] 5.1 Update `App.tsx`: change `selectedId` from `string | null` to `number | null`; update all `apartment.address` → `apartment.addressInput`; update score references to `searchFitScore`
- [ ] 5.2 Update `apartment-data-table.tsx`: replace legacy column accessors with backend field names; extract borough from `addressNormalized` for subtitle; display `bedrooms` formatted (0→"Studio", 1→"1BR", etc.); display `workflowStatus` as colored badge; format transit as `"{nearestSubwayMinutes}m subway / {commuteMinutes}m commute"`; drop reviewer column; default sort by `finalDecisionScore` desc → `searchFitScore` desc
- [ ] 5.3 Update `AddApartmentSheet.tsx`: change form fields from legacy names to backend names (`address` → `addressInput`, `beds` → `bedrooms`, `baths` → `bathrooms`, `sqft` → `squareFeet`, `status` → `workflowStatus`, `amenities` → individual feature toggles)
- [ ] 5.4 Update `CompareSheet.tsx`: update field accesses to backend names
- [ ] 5.5 Update `ApartmentDetailsDialog.tsx`: update field accesses to backend names
- [ ] 5.6 Update `MapViewport.tsx`: change `lat`/`lng` → `latitude`/`longitude`; update score reference to `searchFitScore`
- [ ] 5.7 Update `app-sidebar.tsx`: update bedroom filter to numeric comparison; replace amenity toggles with "Laundry"→`laundry`, "Elevator"→`elevator`, "Doorman"→`doorman`, "Dishwasher"→`dishwasher` (drop "Pets"); reduce transit toggles to only "Under 10 min to subway"; reduce exclusion toggles to only "Walk-ups"
- [ ] 5.8 Update `section-cards.tsx`: update score, rent, and address field accesses
- [ ] 5.9 Update `google-maps-url.ts`: change `lat`/`lng` → `latitude`/`longitude`; change `address` → `addressInput`
- [ ] 5.10 Update `mock-apartments.ts`: replace all legacy seed data with backend-shaped seed data (or delete and rely on MSW only)
- [ ] 5.11 Run `tsc --noEmit` and fix all type errors across components

## 6. Map API Wiring

- [ ] 6.1 Import `fetchMapData` in `MapViewport.tsx`; call on mount
- [ ] 6.2 Replace `generateMockNearbyPOIs()` with `POIPoint[]` from API response
- [ ] 6.3 Update POI marker rendering to use `POIPoint` shape (`latitude`, `longitude`, `name`, `type`, `distanceM`)
- [ ] 6.4 Add route polyline rendering from `RoutePolyline.encoded` (use `@mapbox/polyline` or similar decoder)
- [ ] 6.5 Update `POILegend.tsx`: use `type` field instead of `category`
- [ ] 6.6 Add staleness check: re-fetch if `POIDisplayRefreshedAt` > 1 hour old on apartment selection change

## 7. Scoring Config Panel

- [ ] 7.1 Create `src/components/ScoringConfigPanel.tsx` with form fields for all `Scoring` properties
- [ ] 7.2 Load config via `loadScoring()` on mount; fall back to `getDefaultScoring()` on error
- [ ] 7.3 Save via `saveScoring()` with 300ms debounce on any field change
- [ ] 7.4 Add sidebar navigation link/button to open the panel (slide-over or collapsible section)
- [ ] 7.5 Handle save errors with transient toast warning

## 8. Refresh UI Wiring

- [ ] 8.1 Add per-row refresh button to `apartment-data-table.tsx` calling `refreshApartment(id, allDomains)`
- [ ] 8.2 Show loading spinner on row during refresh
- [ ] 8.3 Wire `refreshBatch` to the existing "Refresh all visible" button in the controls
- [ ] 8.4 Show confirmation toast on batch refresh completion

## 9. Error Boundary & Telemetry

- [ ] 9.1 Create `src/components/ErrorBoundary.tsx` React error boundary
- [ ] 9.2 Send telemetry on caught errors with `flow_name: "runtime_error"`
- [ ] 9.3 Render fallback UI ("Something went wrong") in error boundary
- [ ] 9.4 Wrap main app content in ErrorBoundary in `App.tsx`

## 10. Test & QA

- [ ] 10.1 Run `tsc --noEmit` — zero errors
- [ ] 10.2 Run `npx vitest run` — all tests pass
- [ ] 10.3 Run `npx biome check --write src/` — zero lint warnings
- [ ] 10.4 Run `openspec validate --all` — all items pass
- [ ] 10.5 Manual smoke test: start backend (`docker compose up -d backend`), start frontend (`npm run dev`), verify apartments load, create/edit/refresh work, scoring config saves, map shows POIs, telemetry fires on error
