## Context

The `google-geocoding-migration` change (23 tasks, all complete) replaced Geoapify with Google Geocoding, added Place ID storage, and implemented POI Place ID resolution. Post-implementation audit surfaced five loose ends that block archiving:

1. README.md, docs/api-setup.md, and docker-compose.yml still reference the removed Geoapify vendor
2. `GeocodePayloadJSON` column was zeroed (set to `""`) instead of dropped — spec says drop, code zeros
3. Existing apartments geocoded pre-migration (Geoapify/Nominatim) have `GooglePlaceID == ""` with no automatic backfill
4. Empty `google-places-poi-resolution` OpenSpec change confuses the board
5. Backend tests don't cover Google Geocoding or Place ID self-heal

## Goals / Non-Goals

**Goals:**

- Documentation accurately reflects Google Geocoding as primary with Nominatim as fallback
- `GeocodePayloadJSON` column spec matches implementation (retained, always empty)
- Existing apartments automatically backfill Place IDs on their next refresh cycle
- Remove ghost `google-places-poi-resolution` change directory
- Add backend test coverage for new Google code paths

**Non-Goals:**

- Changing the Google Geocoding implementation itself (works correctly)
- Adding new API endpoints or frontend UI changes
- Dropping columns from SQLite (destructive, unnecessary)
- Resolving POI Place IDs differently (already implemented in `poiDisplay()`)

## Decisions

### Decision 1: Retain `GeocodePayloadJSON` column, set to empty string

**Chosen**: Keep the column in model + scan + store, always set to `""` on write. Update spec to say "SHALL NOT contain raw API response data" instead of "column SHALL NOT exist."

**Rationale**: The column is zero-cost — one empty string per row. Dropping it requires an SQLite `ALTER TABLE DROP COLUMN` migration which is destructive and prevents rollback. The compliance goal (no raw payload persisted) is achieved either way. Simplicity first.

**Alternatives considered**:

- Drop column via migration → risk of data loss on rollback, no real benefit
- Remove from model but keep in SQLite (desync) → violates store persistence contract

### Decision 2: Self-heal in `Refresh()` geocode path

**Chosen**: In `Refresh()`, when `RefreshGeocode` is requested, always call `geocode()` regardless of existing coordinates. The geocode cache (24h TTL) prevents redundant API calls for recently-geocoded apartments. For apartments with empty `GooglePlaceID`, re-geocode via Google fills it in automatically.

**Rationale**: The cache already prevents duplicate API calls for apartments that were geocoded recently. Adding a separate "needs re-geocode" check would be redundant with cache hits. The only apartments that hit the live API are: (a) new apartments, (b) cache-miss apartments. Both benefit from Place ID backfill.

**Alternatives considered**:

- Add `needs_place_id` flag → duplicate of cache-miss logic, adds complexity
- Add explicit "re-geocode all" button → manual intervention, doesn't auto-heal
- Skip geocode if GooglePlaceID already set → prevents refreshing stale coordinates; unnecessary since coordinates don't change for the same address

### Decision 3: Documentation updates — README + api-setup.md + docker-compose

**Chosen**: Update all three files in a single commit:

- `README.md`: Replace Geoapify row with Google Geocoding in the API keys table
- `docs/api-setup.md`: Replace Geoapify section with Google Geocoding setup (reuse existing Directions API setup steps — same API key)
- `docker-compose.yml`: Remove `GEOAPIFY_API_KEY` env var line

**Rationale**: Clean state after vendor removal. `GOOGLE_MAPS_API_KEY` already present in all three files — just need to document it covers Geocoding too.

### Decision 4: Ghost change cleanup

**Chosen**: Delete `openspec/changes/google-places-poi-resolution/` directory entirely. The POI Place ID resolution was implemented within `google-geocoding-migration` (tasks 2.1–2.6).

**Rationale**: Zero-artifact change with no tasks. Keeping it confuses the OpenSpec board.

## Risks / Trade-offs

**[Risk] Re-geocoding all cache-miss apartments could spike API costs**
→ **Mitigation**: Cache is 24h TTL, so re-geocode only fires once per apartment per day. Existing apartments hit this once (backfill), then cache. For 50 apartments, that's 50 geocode calls ($0.25 at $5/1K rate). Well within free tier ($200 credit/month).

**[Risk] Self-heal depends on `RefreshGeocode` domain being requested**
→ **Mitigation**: `RefreshGeocode` is in the default domain list and is requested on every apartment create and on manual refresh. Users who never refresh will keep their old coordinates — acceptable.

**[Risk] Spec relaxation could be seen as weakening compliance**
→ **Mitigation**: The requirement is about NOT persisting raw payload data. Empty string achieves this. The original spec's DROP COLUMN was aspirational and SQLite-hostile.
