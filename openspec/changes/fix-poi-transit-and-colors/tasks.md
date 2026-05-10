## 1. Backend — Overpass Query Additions

- [ ] 1.1 In `poiDisplay()`, add three node groups to the Overpass query string: `node(around:…)[railway=station]`, `node(around:…)[public_transport=stop_position]`, `node(around:…)[highway=bus_stop]`

## 2. Backend — Transit Classification

- [ ] 2.1 In `classifyPOI()`, extract `railway`, `highway`, and `public_transport` tags before the switch block
- [ ] 2.2 Add transit cases before the shop catch-all: `railway=station` with `station=subway` → `"subway"`, `railway=station` (other) → `"train"`, `public_transport=stop_position` → `"bus"`, `highway=bus_stop` → `"bus"`

## 3. Backend — Transit Classification Tests

- [ ] 3.1 Add transit assertions to `TestClassifyPOISeparatesCoffeeAndBar` in `providers_test.go`: subway station (railway=station + station=subway → "subway"), train station (railway=station → "train"), bus stop (highway=bus_stop → "bus"), modern bus stop (public_transport=stop_position → "bus")

## 4. Backend — Place ID Exemption

- [ ] 4.1 In the `poiDisplay()` Place ID resolution loop, add a type-based guard: skip POIs with `type` in `["subway", "train", "bus"]` before the name-based category fallback check
- [ ] 4.2 Extract Place ID guard to a testable function `shouldResolvePlaceID(poi models.POIPoint) bool` and add unit test verifying it returns false for transit types

## 5. Frontend — MapViewport Colors and Labels

- [ ] 5.1 In `MapViewport.tsx` `POI_COLORS`: add `train: "#3b82f6"`, `bus: "#3b82f6"`. Change `pharmacy` from `"#22c55e"` to `"#06b6d4"`
- [ ] 5.2 In `MapViewport.tsx` `CATEGORY_LABELS`: add `train: "Transit"`, `bus: "Transit"`
- [ ] 5.3 In `MapViewport.tsx` category grouping logic: add `|| poi.type === "train" || poi.type === "bus"` to the transit condition

## 6. Frontend — POILegend Colors and Labels

- [ ] 6.1 In `POILegend.tsx` `POI_COLORS`: add `train: "#3b82f6"`, `bus: "#3b82f6"`. Change `pharmacy` from `"#22c55e"` to `"#06b6d4"`
- [ ] 6.2 In `POILegend.tsx` `CATEGORY_LABELS`: add `train: "Transit"`, `bus: "Transit"`

## 7. Frontend — Color and Category Tests

- [ ] 7.1 Add `getPOIColor` test: `"train"` and `"bus"` → `#3b82f6`, `"pharmacy"` → `#06b6d4`, `"parks"` → `#22c55e` (regression: green preserved)
- [ ] 7.2 Add category grouping test: `"train"` and `"bus"` route to transit group (blue), unknown types fall to dining (orange)

## 8. Validation

- [ ] 8.1 `go build ./...` — no compile errors
- [ ] 8.2 `go vet ./...` — no warnings
- [ ] 8.3 `gofmt -l .` — no unformatted files
- [ ] 8.4 `go test ./...` — all tests pass
- [ ] 8.5 `tsc --noEmit` — no type errors
- [ ] 8.6 `biome check` — no lint errors
- [ ] 8.7 `openspec validate --all` — all specs pass
- [ ] 8.8 Manual: Refresh POI data for apartment near Grand Central → verify transit stations (blue dots, "Transit" labels) appear on map
- [ ] 8.9 Manual: Verify Pharmacy and Parks markers use distinct colors (cyan vs green) on map and legend
- [ ] 8.10 Manual: Verify Transit layer toggle hides/shows all transit types (subway, train, bus)
- [ ] 8.11 Manual: Click a transit POI → verify popup shows Maps + OSM links, OSM link resolves
- [ ] 8.12 Manual: Verify POI counts/nearest minutes include transit categories after refresh
- [ ] 8.13 Manual: Check provider metrics/logs — no "google_places" Find Place calls for transit-type POIs
