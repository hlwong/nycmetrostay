# Implementation Output: fix-poi-transit-and-colors

**Date:** 2026-05-10
**Schema:** spec-driven
**Progress:** 20/26 tasks complete (all automated tasks done)

---

## Summary

Implemented transit POI fetching, classification, Place ID exemption, frontend colors/labels, and full automated validation for the `fix-poi-transit-and-colors` change.

---

## Changes Made

### Backend: `backend/internal/integrations/providers.go`

**1.1 — Overpass query additions (line ~596):**

- Added three node groups to the POI display query: `[railway=station]`, `[public_transport=stop_position]`, `[highway=bus_stop]`
- Transit nodes are fetched in the same single Overpass query (no extra API calls)

**2.1–2.2 — Transit classification in `classifyPOI()` (line ~883):**

- Extracted `railway`, `highway`, `public_transport` tags before the switch block
- Added transit cases before the shop catch-all:
    - `railway=station` + `station=subway` → `"subway"`
    - `railway=station` (other) → `"train"`
    - `public_transport=stop_position` → `"bus"`
    - `highway=bus_stop` → `"bus"`

**4.1–4.2 — Place ID exemption (line ~660, ~935):**

- Added `shouldResolvePlaceID(poi models.POIPoint) bool` function — returns false for transit types
- Added type-based guard in the Place ID resolution loop before the category fallback check

### Backend: `backend/internal/integrations/providers_test.go`

**3.1 — Transit classification tests:**

- Added assertions: subway → "subway", train → "train", bus_stop → "bus", stop_position → "bus"

**4.2 — `shouldResolvePlaceID` unit test:**

- Table-driven test verifying false for subway/train/bus, true for restaurant/pharmacy/park/shopping

### Frontend: `frontend-v2/src/components/map/MapViewport.tsx`

**5.1 — POI_COLORS:** Added `train: "#3b82f6"`, `bus: "#3b82f6"`. Changed `pharmacy` from `"#22c55e"` to `"#06b6d4"`
**5.2 — CATEGORY_LABELS:** Added `train: "Transit"`, `bus: "Transit"`
**5.3 — Category grouping:** Extended transit condition to include `poi.type === "train" || poi.type === "bus"`

- Exported `getPOIColor()` for testing

### Frontend: `frontend-v2/src/components/map/POILegend.tsx`

**6.1 — POI_COLORS:** Added `train: "#3b82f6"`, `bus: "#3b82f6"`. Changed `pharmacy` from `"#22c55e"` to `"#06b6d4"`
**6.2 — CATEGORY_LABELS:** Added `train: "Transit"`, `bus: "Transit"`

### Frontend: `frontend-v2/src/components/map/MapViewport.test.tsx`

**7.1–7.2 — Color and category tests:**

- `getPOIColor` tests: train/bus → `#3b82f6`, pharmacy → `#06b6d4`, parks → `#22c55e` (green preserved)
- Category grouping tests: train and bus route to transit group (blue), unknown types → dining (orange)

---

## Validation Results

| Check                     | Result                    |
| ------------------------- | ------------------------- |
| `go build ./...`          | ✅ Pass                   |
| `go vet ./...`            | ✅ Pass                   |
| `gofmt -l .`              | ✅ No unformatted files   |
| `go test ./...`           | ✅ All backend tests pass |
| `tsc --noEmit`            | ✅ No type errors         |
| `biome check`             | ✅ No lint errors         |
| `openspec validate --all` | ✅ 40/40 passed           |

---

## Remaining Tasks (Manual QA)

- 8.8 Refresh POI data for apartment near Grand Central → verify transit stations appear
- 8.9 Verify Pharmacy (cyan) vs Parks (green) color distinction
- 8.10 Verify Transit layer toggle hides/shows all transit types
- 8.11 Verify transit POI popup shows Maps + OSM links
- 8.12 Verify POI counts/nearest minutes include transit categories
- 8.13 Verify no Find Place API calls for transit-type POIs

---

## Open Risks

- `public_transport=stop_position` and `highway=bus_stop` can both exist on the same node (OSM ID dedup handles this)
- Pharmacy color change from green to cyan is a visual regression consideration — spec explicitly approves this
- No performance concerns: transit nodes add ~dozens of elements to the Overpass response
