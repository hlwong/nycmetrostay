## Why

Three geocoding providers (Geoapify, Nominatim fallback, Google Directions) scattered across the backend. Geoapify costs money and returns no Place IDs. Google Geocoding costs the same ($5/1K) but returns Place IDs as a free bonus, enabling deep-linked Google Maps URLs for apartments. Consolidating to Google Maps eliminates a vendor, simplifies the stack, and lays the foundation for POI business resolution via Find Place API.

## What Changes

- **Drop Geoapify geocoding** — remove Geoapify API key, provider code, and cache. Keep Nominatim as free fallback for geocoding resilience.
- **Keep Nominatim fallback** — free, rate-unlimited, eliminates single point of failure if Google API is unreachable
- **Add Google Geocoding** — primary provider, returns `place_id`, `formatted_address`, `lat`, `lng`, `location_type`. Nominatim stays as free fallback.
- **Store Place ID on apartments** — new `GooglePlaceID` column in SQLite, surfaced to frontend
- **Add POI Place ID resolution** — call Find Place API during POI refresh, cache Place IDs permanently in POI table
- **Update frontend URL builders** — apartment Maps links use Place ID when available; POI links use Place ID → OSM element → coordinates fallback chain
- **Remove raw payload storage** — `GeocodePayloadJSON` column dropped (no debug value, 30-day TTL headache)

## Capabilities

### New Capabilities

- `google-geocoding`: Replace Geoapify with Google Geocoding for address geocoding. Keep Nominatim as free fallback. Store Place IDs on apartments for deep-linked Google Maps URLs.
- `poi-place-id-resolution`: Resolve Overpass POI names to Google Place IDs via Find Place API during POI refresh. Cache Place IDs permanently.

### Modified Capabilities

- `google-maps-handoff`: Update URL builders to use Place IDs when available, with OSM element and coordinate fallbacks.
- `provider-response-caching`: Place IDs exempt from TTL restrictions (per Google ToS). Drop raw payload caching for geocoding responses.

## Impact

- **Affected code**: `backend/internal/integrations/providers.go` (geocode function + new resolvePlaceID), `backend/internal/models/models.go` (GeocodeResult + POIPoint), `backend/internal/data/store.go` (new columns), `frontend-v2/src/utils/google-maps-url.ts` (URL builders), `frontend-v2/src/types/index.ts` (POIPoint + Apartment)
- **Infrastructure**: Reuses existing `GOOGLE_MAPS_API_KEY` env var — same key already used for Directions API. No new env var needed for Geocoding + Places.
- **No breaking changes** — API response shapes preserved, just richer
- **Cost**: Marginal — Geocoding $5/1K (first 10K free/month), Find Place $2.83/1K. All within $200/month credit pool shared with existing Directions API usage
