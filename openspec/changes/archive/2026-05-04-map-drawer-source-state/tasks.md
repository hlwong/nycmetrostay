## 1. Drawer provenance state

- [x] 1.1 Add a frontend-v2-only drawer provenance descriptor that records drawer origin and data source state
- [x] 1.2 Thread the provenance descriptor through `App` so the shared drawer can distinguish Board vs Map openings

## 2. Drawer chrome

- [x] 2.1 Render an explicit source/provenance strip in `ApartmentDrawer`
- [x] 2.2 Show map-specific freshness and refresh controls only when the drawer is opened from the Map tab

## 3. Refresh plumbing

- [x] 3.1 Reuse the existing map refresh callback from the map-originated drawer
- [x] 3.2 Update the drawer source/provenance display after a successful refresh

## 4. Verification

- [x] 4.1 Add or update frontend-v2 tests for Board-opened, Map-opened, live, cached, and demo drawer states
- [x] 4.2 Run Biome checks and TypeScript type checking
- [x] 4.3 Run the frontend-v2 test suite covering the drawer provenance behavior
