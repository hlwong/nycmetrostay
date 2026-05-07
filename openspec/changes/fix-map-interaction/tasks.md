## 1. Remove placeholder text (C1/B3)

- [x] 1.1 In `MapViewport.tsx`, locate the `<CardDescription>` containing "Quiet context surface. Keep it wide and low-noise." Replace with "Interactive map view" or remove the element if it conveys no useful information.
- [ ] 1.2 Verify no placeholder text renders on the map in the running app.

## 2. Migrate to Leaflet native dblclick (B6, m12)

- [x] 2.1 Replace the manual 300ms-timer logic in `handlePinClick` with separate Leaflet event handlers: `click` → calls `selectApartment(id)`, `dblclick` → calls `openViewMode(id)`.
- [x] 2.2 Remove `lastClickTime` state/ref used by the old timer.
- [ ] 2.3 Test single-click selects apartment, double-click opens detail dialog.

## 3. Add compare toggle to popup button (m1/M5/M22)

- [x] 3.1 Update the popup "Compare" button to check whether the apartment is already in `compareSelectedIds`.
- [x] 3.2 When NOT in set: render "+ Compare" button. On click, add to compare set, show toast.
- [x] 3.3 When IN set: render "− Remove" button (destructive/outline variant). On click, remove from compare set, show toast.
- [x] 3.4 When compare set is full (3 items) and apartment not in set: show disabled tooltip or toast explaining cap.

## 4. Selected pin visual distinction (m14)

- [x] 4.1 Pass `selected={item.id === workspace.selectedApartmentId}` to each pin's `PinScoreDial`.
- [x] 4.2 In `PinScoreDial.tsx`, accept optional `selected: boolean` prop (default false). When true, render with a highlight ring, larger size, or distinct border.
- [ ] 4.3 Verify deselecting (empty-space click) clears the highlight.

## 5. POI marker visual differentiation (N2)

- [x] 5.1 In `MapViewport.tsx`, assign a distinct CSS class to apartment pin DIV icons (e.g., `apartment-pin-icon`) separate from POI markers (`poi-marker-icon`).
- [x] 5.2 Style apartment pins: larger size (~32px), distinct border-color, with PinScoreDial score overlay.
- [x] 5.3 Style POI markers: smaller size (~16px), simple colored dot matching POI legend category color.
- [ ] 5.4 Verify at zoom ~15: apartment pins are visually dominant and distinguishable from the sea of POI dots.

## 6. Baseline tests — MapViewport existing behavior

- [x] 5.1 Create `frontend-v2/src/components/map/MapViewport.test.tsx` with Leaflet mocked.
- [x] 5.2 Baseline: renders map container, OSM tile layer mocked.
- [x] 5.3 Baseline: renders apartment pins for valid lat/lng, excludes NaN/0 coords.
- [x] 5.4 Baseline: renders PinScoreDial with correct score on each pin.
- [ ] 5.5 Baseline: renders popup with address, rent, beds, transit, score badge.
- [ ] 5.6 Baseline: renders POI markers when apartment selected and zoom ≥ 13.
- [ ] 5.7 Baseline: renders POI legend when pins visible.
- [x] 5.8 Baseline: renders "Recenter" and "Hide pins"/"Show pins" toggle.
- [ ] 5.9 Baseline: renders route polyline when data available.
- [x] 5.10 Baseline: renders map focus badge in top-left corner.

## 6. Baseline tests — MapViewport existing interactions

- [ ] 6.1 Baseline: pin click selects apartment.
- [ ] 6.2 Baseline: empty space click deselects apartment.
- [ ] 6.3 Baseline: "Recenter" flies map to selected apartment.
- [ ] 6.4 Baseline: "Hide pins" toggles pin visibility.
- [ ] 6.5 Baseline: "Maps" button opens Google Maps URL in new tab.
- [ ] 6.6 Baseline: "Commute" button opens commute directions.
- [ ] 6.7 Baseline: +Compare adds apartment to set.
- [ ] 6.8 Baseline: zoom change updates POI radius tier.

## 7. Baseline tests — PinScoreDial

- [ ] 7.1 Create/update `frontend-v2/src/components/map/PinScoreDial.test.tsx`.
- [ ] 7.2 Baseline: renders score badge with correct score number.
- [ ] 7.3 Baseline: uses temperature color scale (color changes with score value).

## 8. Fix-specific tests

- [x] 8.1 Test no placeholder text renders ("Quiet context surface" absent).
- [ ] 8.2 Test PinScoreDial renders with `selected={true}` using distinct visual class/style.
- [ ] 8.3 Test PinScoreDial renders with `selected={false}` using default style.
- [ ] 8.4 Test compare toggle logic: add button → remove button → add button cycle.
- [ ] 8.5 Test toast fires on compare add and remove from popup.
- [ ] 8.6 Test POI markers and apartment pins use distinct CSS classes/marker styles.

## 9. Verification

- [ ] 9.1 Run `cd frontend-v2 && npx vitest run` — all tests pass.
- [ ] 9.2 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [ ] 9.3 Run `cd frontend-v2 && npx biome check src/` — no new errors.
- [ ] 9.4 QA: Verify no placeholder text, selected pin visually distinct, compare toggle works, dblclick behavior correct.
