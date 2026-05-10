## Why

The google-geocoding-migration change (23/23 tasks) shipped Google Geocoding as primary provider, Place ID storage, and POI Place ID resolution. Five loose ends remain: documentation still advertises the removed Geoapify vendor, the `GeocodePayloadJSON` column was zeroed instead of dropped (spec drift), existing apartments never self-heal missing Place IDs, a ghost `google-places-poi-resolution` change confuses the board, and backend tests don't cover the new Google code paths. Clean these up before archive.

## What Changes

- **Update documentation** — remove all Geoapify references from README.md, docs/api-setup.md, and docker-compose.yml. Google Geocoding replaces Geoapify as primary; Nominatim stays as free fallback.
- **Relax raw payload spec** — the `GeocodePayloadJSON` column is retained but always set to empty string. Update the `google-geocoding` spec to match implementation reality (simpler than a destructive SQLite column drop).
- **Self-heal missing Place IDs** — apartments with non-zero lat/lng and empty `GooglePlaceID` get re-geocoded on next refresh (lazy, no migration).
- **Remove ghost change** — delete `openspec/changes/google-places-poi-resolution/` (already implemented in geocoding-migration).
- **Backend tests** — add test coverage for Google Geocoding response parsing and Place ID self-heal path.

## Capabilities

### New Capabilities

- `geocode-self-heal`: Existing apartments geocoded before the Google migration (by Geoapify or Nominatim) automatically re-geocode via Google on their next refresh cycle, backfilling Place IDs without user intervention.

### Modified Capabilities

- `google-geocoding`: Relax the "GeocodePayloadJSON column removed" requirement to "column retained, always set to empty string." The original spec mandated a DROP COLUMN migration, but SQLite column drops are destructive and unnecessary when zeroing achieves the same compliance goal (no raw payload persisted).

## Impact

- **Affected code**: `backend/internal/models/models.go` (no change needed — field stays), `backend/internal/data/store.go` (add self-heal trigger in scan or refresh), `backend/internal/integrations/providers.go` (self-heal check in Refresh), `backend/internal/app/server_test.go` (update assertions), `backend/internal/data/store_test.go` (add GooglePlaceID assertions)
- **Documentation**: `README.md`, `docs/api-setup.md`, `docker-compose.yml`
- **OpenSpec cleanup**: Delete `openspec/changes/google-places-poi-resolution/`
- **No breaking changes** — column stays, behavior is additive
