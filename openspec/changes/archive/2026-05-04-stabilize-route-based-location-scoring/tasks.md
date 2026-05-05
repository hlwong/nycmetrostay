## 1. Cache Model Split

- [x] 1.1 Add separate persistence fields for score-driving POI caches and display-only POI caches
- [x] 1.2 Add separate cache fields or structures for score-driving subway inputs where needed
- [x] 1.3 Add refresh timestamps and any supporting metadata needed to distinguish scoring vs display location caches

## 2. Route-Based Nearest-Item Inputs

- [x] 2.1 Implement candidate filtering for nearest subway routing
- [x] 2.2 Implement candidate filtering for nearest grocery and pharmacy routing
- [x] 2.3 Update `Location Fit` input derivation to consume route-based nearest-item results for subway, grocery, and pharmacy

## 3. Invalidation And Refresh Rules

- [x] 3.1 Implement cache invalidation rules for address or geocode changes
- [x] 3.2 Implement cache invalidation rules for commute-setting changes
- [x] 3.3 Implement cache invalidation rules for POI display-radius changes without changing score-driving inputs

## 4. Verification

- [x] 4.1 Add tests proving POI display-radius changes do not change `Location Fit`
- [x] 4.2 Add tests for route-based nearest-item input selection from candidate sets
- [x] 4.3 Add tests for cache invalidation behavior across address, commute, and display-radius changes

## 5. Cleanup

- [x] 5.1 Update the UI to show when cached display context no longer matches the selected POI radius
- [x] 5.2 Show top-level confidence with `Final Decision Score` in the comparison board
- [x] 5.3 Reconcile the POI-radius wording in the preference spec with manual-refresh-only behavior
