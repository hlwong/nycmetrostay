## Context

`scoring.Apply(apartment, prefs)` currently does two unrelated things:

1. Parses 5 JSON payload strings into typed Go structs
2. Computes scores from those typed structs

The data layer (`scanApartment`) already follows this pattern for `VendorSuggestion` — it unmarshals `VendorPayloadJSON` into `apartment.VendorSuggestion` at DB read time. The other 4 payloads should follow the same pattern.

JSON payloads are the stored form (database columns). Parsing them is a data-layer responsibility. Scoring is a pure computation — it should receive typed inputs, not wire-format strings.

## Goals / Non-Goals

**Goals:**

- Remove all `json.Unmarshal` calls from `scoring.go`
- Add typed result fields to `models.Apartment` for commute, subway scoring, POI scoring, and POI display results
- Move JSON parsing to `scanApartment` (data layer), executed once at DB read time
- Scoring tests use typed structs instead of JSON strings
- Zero behavior change — identical scores, confidence, must-have state

**Non-Goals:**

- No database migration (payload columns remain as-is)
- No API contract change (the JSON response already includes `computed` breakdown, not raw payloads)
- No frontend changes

## Decisions

### 1. New fields use existing model types, no new types

**Decision**: Add `CommuteResult`, `SubwayScoringResult`, `POIScoringResult`, and `POIDisplayResult` as direct fields on `models.Apartment`, matching the types already defined in `models.go`.

**Alternatives considered**:

- **New intermediary types**: Unnecessary — the existing types (`CommuteResult`, etc.) are exactly what we need
- **Just pass parsed structs to Apply as separate args**: Would require changing all 8 call sites in `server.go` to parse first, then call. More code churn, same result
- **A `ParsedPayloads` wrapper struct**: One extra indirection layer with no benefit

### 2. Parse in `scanApartment`, not in a separate function

**Decision**: Extend `scanApartment` to parse all 5 payloads during row scanning, matching how `VendorSuggestion` is already handled.

**Alternatives considered**:

- **Separate `parsePayloads(*Apartment)` function**: Would need to be called in multiple places (`GetApartment`, `ListApartments`, `GetScopedMapData`). More call sites to maintain
- **Lazy parsing on first access**: Over-engineered for this use case — payloads are always needed for scoring

### 3. Legacy fallback moves to `scanApartment`

**Decision**: `scoringPayloadOrLegacy(dedicated, legacy string)` moves into `scanApartment` logic. The apartment struct holds only the resolved result; `scoring.go` never sees the legacy/dedicated distinction.

**Rationale**: This is the JSON-parsing boundary — `scanApartment` decides which payload to parse. The scoring module gets a single resolved typed value.

### 4. JSON tags on new fields: `json:"-"` to match existing payload fields

**Decision**: The new typed fields use `json:"-"` tag (excluded from JSON serialization), matching `VendorPayloadJSON` and other raw payload fields.

**Rationale**: The API response already exposes `computed` breakdowns from these payloads. Exposing raw parsed structs would duplicate data and break the existing API contract.

### 5. Providers.go must update typed fields alongside JSON

**Decision**: `integrations/providers.go` `RefreshApartment` must set typed result fields when it writes fresh JSON payloads, and zero typed fields when it clears JSON on coordinate changes.

**Rationale**: After the refactor, `scoring.Apply` reads typed fields. If `RefreshApartment` writes fresh JSON but doesn't update the typed fields, the next scoring pass uses stale values from the DB read. The same applies to the invalidation functions in `server.go` (`invalidateAddressDerivedData`, `invalidateForPreferenceChanges`).

**Alternatives considered**:

- **Have Apply re-parse if typed fields are zero**: Defeats the purpose — parsing would still happen for refresh paths
- **Parse in Apply, cache in typed fields**: Adds complexity (nil checks, dirty flags) with no benefit over doing it once at the source
- **Lazy-load typed fields in accessor methods**: Over-engineered for 4 fields — simpler to set them at write time

## Risks / Trade-offs

- **Memory: 4 extra structs per apartment in memory** → Negligible. The JSON strings are already in memory; parsing them into structs adds ~1KB per apartment. At 1000 apartments, that's ~1MB — not a concern
- **`scanApartment` grows ~40 lines** → Acceptable. It's already 100+ lines; this is the natural place for data transformation
- **If payload JSON format changes**, both `scanApartment` and any code that writes payloads need updating → No worse than current state (both `scoring.go` parsers and `providers.go` writers would need updating)

## Migration Plan

1. Add fields to `models.Apartment` (no database change)
2. Extend `scanApartment` to parse payloads into new fields
3. Update `scoring.Apply` to read typed fields
4. Remove JSON parsing helpers from `scoring.go`
5. Update tests
6. `go build ./...` + `go test ./...` + `go vet ./...`
7. No rollback needed — zero behavior change

## Open Questions

None.
