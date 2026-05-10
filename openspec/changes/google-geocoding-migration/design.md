## Context

Current geocoding stack: Geoapify (primary) + Nominatim (fallback). Both return address → lat/lng but no Google Place IDs. POI data comes from Overpass with OSM element IDs but no Google Place IDs. Users see coordinate-only Google Maps links for POIs.

Google Geocoding API returns Place IDs alongside lat/lng at equivalent cost. Find Place API resolves business names to Place IDs. Both share the same API key and $200/month credit pool as Directions (already in use).

## Goals / Non-Goals

**Goals:**
- Single geocoding provider (Google) with one API key
- Place IDs on apartments for deep-linked Google Maps URLs
- Place IDs on POIs via Find Place API, cached permanently
- Drop Geoapify dependency, Nominatim fallback, raw payload storage

**Non-Goals:**
- Place Details API (ratings, hours) — defer
- Real-time Place ID resolution — batch during POI refresh only
- Overpass replacement — no Google equivalent for free POI radius search

## Decisions

### Decision 1: Google Geocoding over Geoapify

**Chosen**: Replace Geoapify with Google Geocoding API.

**Rationale**: Same cost ($5/1K), returns Place IDs as free bonus, consolidates billing under one key. Geoapify provides no features Google doesn't match. Drop Nominatim entirely — Google handles all geocoding.

### Decision 2: Find Place API for POI Place IDs

**Chosen**: Use Find Place (Text Search) with `fields=place_id` only ($2.83/1K).

**Rationale**: We already have POI name + coordinates from Overpass. Find Place uses `input=POI+name&locationbias=circle:500@lat,lng` to resolve the exact business. Place IDs are exempt from caching restrictions — store permanently.

### Decision 3: Fallback chain for POI URLs

**Chosen**: `place_id` → OSM element (`/node/ID`) → coordinates (`?mlat/lon`).

**Rationale**: Not all POIs will resolve to Google Place IDs (generic names, unmapped businesses). OSM element URL is the best free fallback. Coordinate URL is the last resort.

### Decision 4: Drop GeocodePayloadJSON column

**Chosen**: Remove raw payload storage entirely.

**Rationale**: Only used for debugging, never surfaced to frontend. Google TTL restrictions make storing raw responses a compliance burden. Structured columns (lat, lng, address, place_id) are sufficient and permanent-cache compliant.

### Decision 5: Reuse existing GOOGLE_MAPS_API_KEY

**Chosen**: Use same API key for Geocoding + Places + Directions.

**Rationale**: Already have the key for Directions API. All three share the $200/month credit pool. No new env var needed.

## Risks / Trade-offs

**[Risk] Google as single point of failure for geocoding**
→ **Mitigation**: Geocoding is a one-time operation per apartment (addresses don't change). Failure during initial geocode can retry. Already-geocoded apartments are unaffected.

**[Risk] Overpass data quality affects Place ID resolution**
→ **Mitigation**: Fallback chain ensures POIs without Place IDs still get usable URLs. OSM element links work for every POI with an ID.

**[Risk] Find Place API may not find all POIs**
→ **Mitigation**: Only resolve during POI refresh. Not-found results store NULL — OSM fallback handles it. No blocking API calls in request path.
