## Context

The frontend-v2 codebase has two parallel type systems:

- **Legacy** (`src/types/index.ts`): `Apartment` with `beds: string`, `baths: string`, `sqft: number`, `score: number`, `status: string`, `transit: string`, `lat`/`lng`, `amenities: string[]`, `address`, `neighborhood` — designed for mock-only operation
- **Backend** (`src/types/backend.ts`): `Apartment` with `bedrooms: number`, `bathrooms: number`, `squareFeet: number`, `searchFitScore: number`, `workflowStatus: WorkflowStatus`, `computed.commuteMinutes`, `latitude`/`longitude`, `addressInput`, feature flags, timestamps — mirroring Go server models exactly

The Go backend (`backend/internal/models/models.go`) is the source of truth. The typed API client (`api/client.ts`) correctly uses backend types but nothing actually calls it end-to-end. MSW mock handlers use legacy shapes, so tests pass against dead data.

The backend API surface (13 endpoints) is stable and complete. The frontend needs to catch up.

## Goals / Non-Goals

**Goals:**
- Replace legacy `Apartment` type with backend `Apartment` type across all 19 consumer files
- Fix all bugs in `api/client.ts` so every endpoint call is correct
- Rewrite MSW mock handlers to match actual Go backend response shapes
- Wire `MapViewport` to consume `fetchMapData()` instead of static mock POI data
- Wire telemetry submission into error boundaries / data flows
- Add a minimal scoring config panel that reads/writes via `GET/PUT /api/scoring`
- Add refresh trigger UI (button in apartment row) wired to `refreshApartment`
- All existing tests pass with updated types and mocks

**Non-Goals:**
- Changing Go backend (it's the source of truth)
- Full review flow UI (just add the missing client function so it's callable)
- POI display UI beyond what map drawing already does
- Telemetry dashboard or analytics (just transmission)
- Production deployment concerns
- Old frontend-v1 codebase

## Decisions

### D1: Type unification — merge backend.ts into index.ts, delete backend.ts

**Choice**: Move all types from `src/types/backend.ts` into `src/types/index.ts`, update the legacy `Apartment` export to be the backend version. Delete `backend.ts`. Update all imports from `@/types/backend` to `@/types`.

**Why**: Two files with overlapping (currently conflicting) `Apartment` exports is the root cause of the drift. A single source of truth prevents re-divergence.

**Alternatives considered**:
- Keep both files and add a translation layer (adapter pattern): adds indirection for no benefit; all consumers need the real shape anyway
- Gradually migrate field by field: takes longer, more confusing intermediate states

### D2: Field migration — direct rename, no compatibility shims

**Choice**: Directly rename legacy field accesses to backend field names everywhere. No `@deprecated` shims, no dual-access patterns.

**Mapping**:
| Legacy | Backend |
|--------|---------|
| `apt.beds` (string) | `apt.bedrooms` (number, format: 0→"Studio", 1→"1BR", 2→"2BR", etc.) |
| `apt.baths` (string) | `apt.bathrooms` (number, format: "{n} bath" or "{n} baths") |
| `apt.sqft` | `apt.squareFeet` |
| `apt.score` | `apt.searchFitScore` |
| `apt.status` ("Top match"/etc.) | `apt.workflowStatus` ("new"/"maybe"/"toured"/"shortlist"/"rejected") — displayed as a colored badge |
| `apt.transit` ("4 min to 72 St") | `apt.computed.nearestSubwayMinutes` + `apt.computed.commuteMinutes` — format as "{n}m subway / {n}m commute" |
| `apt.address` | `apt.addressInput` (primary line) |
| `apt.neighborhood` | borough extracted from `apt.addressNormalized` (subtitle line) — parse "Manhattan"/"Brooklyn"/"Queens"/"Bronx"/"Staten Island" from normalized address string |
| `apt.amenities: string[]` | individual feature flags: `elevator` (yes/no/unknown), `laundry` (in_unit/in_building/none/unknown), `doorman` (yes/no/unknown), `dishwasher` (yes/no/unknown), `liveInSuper` (yes/no/unknown) |
| `apt.lat`/`apt.lng` | `apt.latitude`/`apt.longitude` |
| `apt.note` | `apt.shortNote` (primary) + `apt.detailedNote` (expandable) |
| `apt.id: string` | `apt.id: number` |
| `apt.nearbyPOIs` | `MapDataResponse.poiPoints` (from separate map-data endpoint) |
| `apt.reviewer` (mock-only) | dropped — no backend equivalent; workflow status + review ratings replace this |
| — (new) | `apt.reviewAdjustment`, `apt.finalDecisionScore` — surfaced in table/comparison views |

**Bedroom filter**: Currently uses `beds: "Studio" | "1 bed" | "2 bed"` (string matching). Change to numeric `bedrooms` comparison (0 = studio, 1 = 1BR, 2+ = 2BR+).

**Amenity filter**: Currently toggles "Laundry", "Elevator", "Pets", "Doorman".
- "Laundry" → `laundry !== "none"`
- "Elevator" → `elevator === "yes"`
- "Doorman" → `doorman === "yes"`
- "Pets" → **dropped** (no backend field; add later as separate capability)
- **New**: add "Dishwasher" toggle → `dishwasher === "yes"`

**Transit filter**: Currently toggles "Under 10 min to subway", "Walkable neighborhood", "Express access".
- "Under 10 min to subway" → `computed.nearestSubwayMinutes <= 10`
- "Walkable neighborhood" → **dropped** (no structured backend data)
- "Express access" → **dropped** (no structured backend data)

**Exclusion filters**: Currently toggles "Walk-ups", "No fee only", "Short lease", "Pets required".
- "Walk-ups" → `doorman !== "yes"` (inverse of doorman filter)
- "No fee only" → **dropped** (unstructured note search, no backend field)
- "Short lease" → **dropped** (unstructured note search, no backend field)
- "Pets required" → **dropped** (no backend field)

**Net effect**: Sidebar shrinks from 11 secondary toggles to 6 (4 amenities + 1 transit + 1 exclusion). Cleaner, and all backed by real data.

**Default sort**: `finalDecisionScore` descending, falling back to `searchFitScore` descending. Replaces the legacy "featured" sort which had no backend meaning.

**Why**: Shims just defer the inevitable and add surface area for bugs. Every consumer needs the real shape eventually — do it once.

### D3: Envelope handling — unwrap once in fetchJSON, return T not APIEnvelope<T>

**Choice**: Fix the three client functions that have `Promise<APIEnvelope<T>>` return types. Change them to `Promise<T>`. The `fetchJSON` helper already unwraps `{ data: T }` → `T`, so the current types are wrong.

**Functions**: `saveApartment` → `Promise<Apartment>`, `refreshApartment` → `Promise<Apartment>`, `loadScoring` → `Promise<Scoring>`

**Why**: The double-envelope is a type-level bug — runtime values are already correct, TypeScript just thinks they're wrapped. No runtime behavior changes, just type correctness.

### D4: PATCH update URL — use `/{id}` in path

**Choice**: Change `saveApartment(isNew=false)` to send `PATCH /api/apartments/{id}` instead of `PATCH /api/apartments`. The body still carries the update fields; the apartment ID now goes in the URL.

**Why**: The backend registers `PATCH /api/apartments/{id}` — sending to `/api/apartments` without an ID is a 404 at best, wrong-match at worst.

### D5: MSW handlers — rewrite to match Go backend shapes exactly

**Choice**: Replace all seed data with Go-model-shaped objects. Use the same JSON field names the Go `json:"..."` tags produce. Remove legacy fields entirely.

**Reason**: Tests need to validate against real API shapes. Testing against mock shapes that don't match the backend is worse than no tests — it provides false confidence.

### D6: Scoring config panel — minimal form, not full design

**Choice**: Add a simple form in the sidebar (or as a collapsible section) with inputs for budget range, bedrooms, bathrooms, square footage, importance toggles for amenities, POI radius, and commute destination/time. Calls `loadScoring` on mount, `saveScoring` on change.

**Why minimal**: The scoring config is functional plumbing, not a UX showcase. A working form that hits the API is sufficient for integration. Fancy UX can come later.

### D7: Map data wiring — swap static POIs for API call

**Choice**: `MapViewport` calls `fetchMapData()` on mount and when selected apartment changes. POI markers on the map come from `MapDataApartment.poiPoints` instead of `generateMockNearbyPOIs()`. Route polylines come from `MapDataApartment.routePolyline`.

**Why**: The map already renders POI markers and polylines — it just needs a different data source.

### D8: Telemetry — fire-and-forget in catch blocks

**Choice**: Wire `sendTelemetry()` into the existing `catch` blocks in `useWorkspaceFilters` (apartment load/save failures) and add a React error boundary that sends telemetry on uncaught errors. Use `flow_name: "apartment_load" | "apartment_save" | "runtime_error"` and appropriate `outcome`.

**Why**: The backend already accepts telemetry. The client function exists. It's two lines in existing error handlers.

### D9: Refresh UI — per-apartment refresh button

**Choice**: Add a refresh icon button to each apartment row in the data table. On click, calls `refreshApartment(id, ["vendor", "geocode", "commute", "subway", "poi"])` and shows a loading spinner until the refreshed apartment comes back.

**Why**: Batch refresh is already supported but single-apartment refresh is the more common user action (e.g., "I just edited this listing, recalculate its scores").

## Risks / Trade-offs

**[R1] Large diff across 19 files** → Break into small, self-contained commits. Each commit targets one logical area (types, then client, then components one-by-one). Tests run after each.

**[R2] MapViewport POI render break** → `fetchMapData` returns `POIPoint[]` per apartment, which has `{name, type, latitude, longitude, distanceM, osmID}` — different from legacy `NearbyPOI {category, name, lat, lng, distanceMeters}`. Update `POILegend` and marker rendering to use unified field names.

**[R3] `neighborhood` field has no backend equivalent** → Extract borough from `addressNormalized` (Geoapify returns "201 West 72nd Street, Manhattan, New York, NY 10023"). Parse for borough keywords. If geocoding hasn't run yet, show nothing — apartment just displays `addressInput` as a single line. No backend change needed; borough is recoverable from the data we already have.

**[R4] Amenity filter UI uses string labels, backend uses feature enums** → Direct mapping: "Doorman"→`doorman==="yes"`, "Laundry"→`laundry!=="none"`, "Elevator"→`elevator==="yes"`, "Dishwasher"→`dishwasher==="yes"`. "Pets" is dropped (no backend field — add as separate capability later).

**[R5] `id` type change (string → number) breaks comparison/selection** → The entire app uses `selectedId: string | null` and string comparison. Change to `selectedId: number | null`. All `id` comparisons become numeric. This is a mechanical change across ~10 files.

**[R6] Bedroom filter changes from string matching to numeric** → `"Studio"` → `bedrooms === 0`, `"1br"` → `bedrooms === 1`, `"2br"` → `bedrooms >= 2`. Filter UI labels stay the same ("Studio", "1BR", "2BR").

**[R7] Status column semantics completely change** → Legacy: derived display labels ("Top match", "Good value", "Budget"). Backend: pipeline stages ("new", "maybe", "toured", "shortlist", "rejected"). Display as colored badges — this is actually more useful since it tracks decision progress.

**[R8] Transit column loses station name** → Legacy: "4 min to 72 St". Backend: `computed.nearestSubwayMinutes` + `computed.commuteMinutes` (numbers). Display as "{n}m subway / {n}m commute". The station name is lost but the comparison data is preserved. Subway line info is available in `computed.nearbyLinesCount`.

**[R9] Sidebar filters shrink from 11 to 6** → "Pets", "Walkable neighborhood", "Express access", "No fee only", "Short lease", "Pets required" all dropped — no backend equivalent. This is a feature, not a bug: every remaining filter is backed by real structured data. Add the dropped filters later as structured backend fields if needed.
