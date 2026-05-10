## Context

Current geocoding stack: Geoapify (primary) + Nominatim (fallback). Both return address → lat/lng but no Google Place IDs. POI data comes from Overpass with OSM element IDs but no Google Place IDs. Users see coordinate-only Google Maps links for POIs.

Google Geocoding API returns Place IDs alongside lat/lng at equivalent cost. Find Place API resolves business names to Place IDs. Both share the same API key and $200/month credit pool as Directions (already in use).

## Goals / Non-Goals

**Goals:**

- Single primary geocoding provider (Google) with one API key
- Place IDs on apartments for deep-linked Google Maps URLs
- Place IDs on POIs via Find Place API, cached permanently
- Drop Geoapify dependency. Keep Nominatim as free fallback.
- Drop raw payload storage

**Non-Goals:**

- Place Details API (ratings, hours) — defer
- Real-time Place ID resolution — batch during POI refresh only
- Overpass replacement — no Google equivalent for free POI radius search

## Decisions

### Decision 1: Google Geocoding as primary, Nominatim as fallback

**Chosen**: Replace Geoapify with Google Geocoding API as primary provider. Keep Nominatim as free fallback if Google is unreachable.

**Rationale**: Google costs the same ($5/1K) but returns Place IDs as free bonus. Keeping Nominatim eliminates the single point of failure — it's free, rate-unlimited, and already implemented.

### Decision 2: Find Place API for POI Place IDs

**Chosen**: Use Find Place (Text Search) with `fields=place_id` only ($2.83/1K). Only resolve when Overpass `tags["name"]` is non-empty — skip generic category fallbacks like "Restaurant".

**Rationale**: Overpass name tags identify real businesses. Fallback category names would match random nearby businesses — waste API calls. Place IDs are exempt from caching restrictions — store permanently.

### Decision 3: Rate limiting for Find Place calls

**Chosen**: Add 100ms delay between sequential Find Place API calls during POI refresh.

**Rationale**: Google Places API has 100 QPS limit. POI refresh processes 15+ POIs per apartment. `time.Sleep(100ms)` between calls stays well under the limit without adding a rate limiter dependency.

### Decision 4: Fallback chain for POI URLs

**Chosen**: `place_id` → OSM element (`/node/ID`) → coordinates (`?mlat/lon`).

**Rationale**: Not all POIs will resolve to Google Place IDs (generic names, unmapped businesses). OSM element URL is the best free fallback. Coordinate URL is the last resort.

### Decision 5: Drop GeocodePayloadJSON column

**Chosen**: Remove raw payload storage entirely.

**Rationale**: Only used for debugging, never surfaced to frontend. Google TTL restrictions make storing raw responses a compliance burden. Structured columns (lat, lng, address, place_id) are sufficient and permanent-cache compliant.

### Decision 6: Reuse existing GOOGLE_MAPS_API_KEY

**Chosen**: Use same API key for Geocoding + Places + Directions.

**Rationale**: Already have the key for Directions API. All three share the $200/month credit pool. No new env var needed.

## Risks / Trade-offs

**[Risk] Google as single point of failure for geocoding**
→ **Mitigation**: Nominatim fallback catches failures. Geocoding is a one-time operation per apartment (addresses don't change). Already-geocoded apartments are unaffected.

**[Risk] Google API rate limits**
→ **Mitigation**: 100ms delay between Find Place calls keeps us under 100 QPS. Geocoding is one call per apartment (not bursty).

**[Risk] Overpass data quality affects Place ID resolution**
→ **Mitigation**: Fallback chain ensures POIs without Place IDs still get usable URLs. OSM element links work for every POI with an ID.

**[Risk] Find Place API may not find all POIs**
→ **Mitigation**: Only resolve during POI refresh. Not-found results store NULL — OSM fallback handles it. No blocking API calls in request path.
