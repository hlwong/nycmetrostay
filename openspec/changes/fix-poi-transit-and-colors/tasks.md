## 1. Backend — Overpass Query Additions

- [ ] 1.1 In `poiDisplay()`, add three node groups to the Overpass query string: `node(around:…)[railway=station]`, `node(around:…)[public_transport=stop_position]`, `node(around:…)[highway=bus_stop]`

## 2. Backend — Transit Classification

- [ ] 2.1 In `classifyPOI()`, extract `railway`, `highway`, and `public_transport` tags before the switch block
- [ ] 2.2 Add transit cases before the shop catch-all: `railway=station` with `station=subway` → `"subway"`, `railway=station` (other) → `"train"`, `public_transport=stop_position` → `"bus"`, `highway=bus_stop` → `"bus"`

## 3. Backend — Place ID Exemption

- [ ] 3.1 In the `poiDisplay()` Place ID resolution loop, add a type-based guard: skip POIs with `type` in `["subway", "train", "bus"]` before the name-based category fallback check

## 4. Frontend — MapViewport Colors and Labels

- [ ] 4.1 In `MapViewport.tsx` `POI_COLORS`: add `train: "#3b82f6"`, `bus: "#3b82f6"`. Change `pharmacy` from `"#22c55e"` to `"#06b6d4"`
- [ ] 4.2 In `MapViewport.tsx` `CATEGORY_LABELS`: add `train: "Transit"`, `bus: "Transit"`
- [ ] 4.3 In `MapViewport.tsx` category grouping logic: add `|| poi.type === "train" || poi.type === "bus"` to the transit condition

## 5. Frontend — POILegend Colors and Labels

- [ ] 5.1 In `POILegend.tsx` `POI_COLORS`: add `train: "#3b82f6"`, `bus: "#3b82f6"`. Change `pharmacy` from `"#22c55e"` to `"#06b6d4"`
- [ ] 5.2 In `POILegend.tsx` `CATEGORY_LABELS`: add `train: "Transit"`, `bus: "Transit"`

## 6. Validation

- [ ] 6.1 `go build ./...` — no compile errors
- [ ] 6.2 `go vet ./...` — no warnings
- [ ] 6.3 `gofmt -l .` — no unformatted files
- [ ] 6.4 `go test ./...` — all tests pass
- [ ] 6.5 `tsc --noEmit` — no type errors
- [ ] 6.6 `biome check` — no lint errors
- [ ] 6.7 `openspec validate --all` — all specs pass
- [ ] 6.8 Manual: Refresh POI data for apartment near Grand Central → verify transit stations (blue dots, "Transit" labels) appear on map
- [ ] 6.9 Manual: Verify Pharmacy and Parks markers use distinct colors (cyan vs green) on the map and legend
