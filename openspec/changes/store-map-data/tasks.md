## 1. Data model

- [ ] 1.1 Add `POIPoint` struct to `models/models.go` with fields: ID, ApartmentID, Name, Type, Latitude, Longitude, DistanceM, OSMID
- [ ] 1.2 Add `RoutePolyline` JSON column to `apartments` model (stores `{ encoded, precision, duration, distance }`)
- [ ] 1.3 Write SQLite migration in `store.go` to create `poi_points` table and add `route_polyline` column to `apartments`
- [ ] 1.4 NO new timestamp columns — reuse existing `POIDisplayRefreshedAt` and `CommuteRefreshedAt` for freshness

## 2. Store layer

- [ ] 2.1 Implement `Store.InsertPOIPoints(apartmentID, []POIPoint)` — deletes old, inserts new
- [ ] 2.2 Implement `Store.GetPOIPoints(apartmentID) []POIPoint`
- [ ] 2.3 Implement `Store.UpdateRoutePolyline(apartmentID, polylineJSON)` 
- [ ] 2.4 Implement `Store.GetRoutePolyline(apartmentID) (json, error)`
- [ ] 2.5 Implement `Store.GetMapData() []MapDataApartment` — joins apartments + POIs + routes

## 3. Integration handlers

- [ ] 3.1 Modify poiDisplay handler to collect individual POI features (name, type, lat, lng, distance, osm_id) and call `InsertPOIPoints` (cap 20 per category). Do NOT store from poiScoring to avoid duplicates.
- [ ] 3.2 Modify subwayScoring handler to store subway station candidates as POI points with `type="subway"` (cap 20). Uses same `poi_points` table.
- [ ] 3.3 Extend `classifyPOI()` to add `coffee` (amenity=cafe) and `bar` (amenity=bar) categories for map toggles.
- [ ] 3.4 Modify commute handler to extract `overview_polyline.points` and route metadata from Directions response, call `UpdateRoutePolyline` with encoded string + precision level (default 1)
- [ ] 3.5 Preserve map-facing POI categories distinct from scoring categories when persisting retained POIs (`coffee`, `bar`, `restaurant`, etc.)

## 4. API endpoints

- [ ] 4.1 Implement `GET /api/map-data` handler — calls `GetMapData()`, returns `{ data: ... }` envelope
- [ ] 4.2 Add `map_data` refresh domain to existing `POST /api/apartments/:id/refresh` — triggers poiDisplay Overpass + Directions for single apartment
- [ ] 4.3 Keep `map_data` as the frontend-facing refresh domain for the map view, even if the backend composes it from poiDisplay + commute internally

## 5. Verify

- [ ] 5.1 Run `go vet ./...` and `go build` to verify compilation
- [ ] 5.2 Run `go test ./...` to verify existing tests pass
- [ ] 5.3 Rebuild Docker (`docker compose up --build -d backend`), test `GET /api/map-data` returns `{ data: ... }` envelope with expected structure
- [ ] 5.4 Frontend runs separately (`cd frontend && npm run dev`) to test against live backend endpoints
