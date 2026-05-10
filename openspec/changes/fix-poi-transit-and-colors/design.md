## Context

The POI display pipeline has two gaps:

1. **Transit POIs not fetched**: The Overpass query in `poiDisplay()` queries `shop`, `amenity`, `tourism`, `leisure`, `sport`, `aeroway` but not `railway`, `public_transport`, or `highway`. The `classifyPOI()` function has no transit classification. Yet the frontend already has a Transit category group (`#3b82f6` blue) with legend entry and layer toggle.

2. **Pharmacy-Parks color collision**: `POI_COLORS` in both `MapViewport.tsx` and `POILegend.tsx` assigns `#22c55e` (green) to both Pharmacy and Parks. The `poi-marker-clustering` spec explicitly defines both as green. Users can't tell them apart on the map. The frontend category grouping logic in `MapViewport.tsx` also only routes `"transit"` and `"subway"` to the Transit layer — new `"train"` and `"bus"` types need to be added.

## Goals / Non-Goals

**Goals:**

- Fetch subway stations, train stations, and bus stops from Overpass during POI display refresh
- Classify transit POIs into distinct types (subway, train, bus) for the frontend Transit layer
- Give Pharmacy a distinct color from Parks (#06b6d4 cyan vs #22c55e green)
- Keep existing POI categories, layer toggling, and clustering behavior unchanged

**Non-Goals:**

- Adding transit POIs to POI scoring (only display)
- Changing the Overpass query structure (additive only)
- Adding bus route lines, ferry terminals, or light rail (scope to station/stop nodes)
- Changing other category colors (only Pharmacy)
- Adding transit station Place ID resolution (deferred)

## Decisions

### Decision 1: Overpass query additions — railway, public_transport, highway

**Chosen**: Add three new tag groups to the existing Overpass query:

- `node(around:…)[railway=station]` — subway and train stations
- `node(around:…)[public_transport=stop_position]` — bus/tram stop positions
- `node(around:…)[highway=bus_stop]` — bus stops

**Rationale**: Nodes only (ways are station buildings, not useful as POI markers). These are the three most common transit node tags in NYC. `railway=station` covers both subway and commuter rail. `public_transport=stop_position` covers bus/tram stops with the modern schema. `highway=bus_stop` covers legacy bus stop tagging.

**Alternatives considered**:

- Also add `[railway=halt]` and `[amenity=bus_station]` → adds noise; NYC doesn't use "halt" tags, bus_station is rare
- Query via separate Overpass call → unnecessary; same radius, same TTL, add to existing query

### Decision 2: Transit classification — three sub-types map to "transit" layer

**Chosen**: In `classifyPOI()`, add:

- `railway=station` with `station=subway` → `"subway"`
- `railway=station` (other) → `"train"`
- `public_transport=stop_position` or `highway=bus_stop` → `"bus"`
  All three route to the frontend's "transit" category group.

**Rationale**: The frontend already maps `"transit"` and `"subway"` to the Transit layer. Adding `"train"` and `"bus"` requires: (a) extending the category grouping condition in `MapViewport.tsx` to include `|| poi.type === "train" || poi.type === "bus"` on the transit branch, and (b) adding `train: "#3b82f6"`, `bus: "#3b82f6"` entries to `POI_COLORS` and `"Transit"` entries to `CATEGORY_LABELS` in both frontend files.

### Decision 3: Pharmacy color — cyan (#06b6d4)

**Chosen**: Change Pharmacy from `#22c55e` (green) to `#06b6d4` (cyan).

**Rationale**: Cyan is visually distinct from all existing colors (blue transit, orange dining, purple shopping, green parks, red healthcare). It's a standard pharmacy/medical cross color in healthcare. No other category uses it.

**Alternatives considered**:

- Amber `#f59e0b` → too close to dining orange
- Pink `#ec4899` → too close to shopping purple
- Keep green, change Parks → parks is naturally green, pharmacy isn't

### Decision 4: No transit Place ID resolution

**Chosen**: Don't resolve Place IDs for transit POIs via Find Place API.

**Rationale**: Transit stations rarely have useful Google Maps business pages (they're infrastructure, not businesses). OSM element URLs are the better link for transit. Adding them to the Place ID resolution list would waste API calls.

## Risks / Trade-offs

**[Risk] Transit POIs may overwhelm the map at low zoom**
→ **Mitigation**: Transit already has no cap (`cat === "transit"` in the categoryCaps logic, line ~533). At zoom < 14, labels are hidden. At zoom < 13, POIs don't render at all. Transit stations are sparse (dozens, not hundreds) — less dense than restaurants or shopping.

**[Risk] `public_transport=stop_position` may duplicate `highway=bus_stop`**
→ **Mitigation**: OSM tags are exclusive — a node is either `highway=bus_stop` or `public_transport=stop_position`, rarely both. Even if duplicated, dedup in `collectPOIPoints()` via OSM ID uniqueness.
