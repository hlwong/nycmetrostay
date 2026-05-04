## 1. Handoff URL construction

- [ ] 1.1 Add a frontend-v2 utility that builds Google Maps apartment and commute handoff URLs from apartment and preference state.
- [ ] 1.2 Define fallback behavior for missing coordinates or missing commute destination.

## 2. UI actions

- [ ] 2.1 Add `Open in Google Maps` and `Open commute in Google Maps` actions to the shared apartment drawer.
- [ ] 2.2 Add the same actions to map-origin affordances such as map pin/popover controls.
- [ ] 2.3 Keep board-cell handoff actions out of the first version.

## 3. Regression coverage

- [ ] 3.1 Add frontend-v2 tests covering coordinates-present and address-fallback apartment handoff.
- [ ] 3.2 Add frontend-v2 tests covering transit commute handoff and disabled behavior when commute destination is missing.

## 4. Verify

- [ ] 4.1 Run `cd frontend-v2 && npm test -- --run src/App.test.tsx src/App.map.integration.test.tsx src/components/MapTab.test.tsx`.
- [ ] 4.2 Run `cd frontend-v2 && npm run build`.
- [ ] 4.3 Run `rtk openspec validate --type change google-maps-handoff`.
